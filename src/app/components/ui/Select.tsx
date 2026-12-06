import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  /** Optional secondary text shown under the label in the menu */
  hint?: string;
}

interface SelectProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  /** Accessible name; also shown before the value when `inlineLabel` is set */
  label: string;
  inlineLabel?: boolean;
  title?: string;
  className?: string;
  /** Menu alignment relative to the trigger */
  align?: 'start' | 'end';
}

const finePointer = () => window.matchMedia('(pointer: fine)').matches;
const subscribePointer = (cb: () => void) => {
  const mq = window.matchMedia('(pointer: fine)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

const TRIGGER =
  'inline-flex items-center gap-1.5 rounded-[5px] border border-rule-strong bg-raised pl-2.5 pr-2 text-[13px] text-ink ' +
  'hover:bg-hover focus-visible:outline-none focus-visible:border-ink min-h-[44px] md:min-h-[32px] whitespace-nowrap';

/**
 * Dropdown in the workbook style. Uses a custom listbox for mouse/keyboard
 * users and the platform's native picker on touch devices, where it is the
 * better experience.
 */
export function Select<T extends string>({
  value,
  options,
  onChange,
  label,
  inlineLabel = false,
  title,
  className = '',
  align = 'start',
}: SelectProps<T>) {
  const isFine = useSyncExternalStore(subscribePointer, finePointer, () => true);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ text: '', at: 0 });
  const listId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  if (!isFine) {
    return (
      <label className={`relative inline-flex items-center ${className}`} title={title}>
        {inlineLabel && <span className="mr-1.5 text-[13px] text-graphite">{label}</span>}
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          aria-label={inlineLabel ? undefined : label}
          className={`${TRIGGER} appearance-none pr-7`}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 w-3.5 h-3.5 text-graphite" />
      </label>
    );
  }

  const openMenu = () => {
    setActive(selectedIndex);
    setOpen(true);
  };

  const choose = (index: number) => {
    onChange(options[index].value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onListKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((i) => Math.min(options.length - 1, i + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActive(0);
        break;
      case 'End':
        e.preventDefault();
        setActive(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(active);
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        buttonRef.current?.focus();
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const now = Date.now();
          const t = typeahead.current;
          t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
          t.at = now;
          const match = options.findIndex((o) => o.label.toLowerCase().startsWith(t.text));
          if (match !== -1) setActive(match);
        }
    }
  };

  return (
    <div ref={rootRef} className={`relative inline-flex items-center ${className}`}>
      {inlineLabel && (
        <span className="mr-1.5 text-[13px] text-graphite" id={`${listId}-label`}>
          {label}
        </span>
      )}
      <button
        ref={buttonRef}
        type="button"
        className={TRIGGER}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={inlineLabel ? undefined : label}
        aria-labelledby={inlineLabel ? `${listId}-label ${listId}-value` : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            openMenu();
          }
        }}
      >
        <span id={`${listId}-value`}>{selected?.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-graphite transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${listId}-opt-${active}`}
          onKeyDown={onListKeyDown}
          className={`absolute top-full z-50 mt-1 min-w-full max-h-72 overflow-auto rounded-md border border-rule-strong bg-raised py-1 shadow-[0_10px_30px_-14px_rgb(var(--scrim)/0.45)] focus:outline-none ${
            align === 'end' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((o, i) => {
            const isSelected = o.value === value;
            return (
              <li
                key={o.value}
                id={`${listId}-opt-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onMouseMove={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={`flex cursor-default items-start gap-2 px-2.5 py-1.5 text-[13px] whitespace-nowrap ${
                  i === active ? 'bg-hover text-ink' : 'text-ink-soft'
                }`}
              >
                <Check className={`mt-0.5 w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-ink' : 'invisible'}`} strokeWidth={2.5} />
                <span>
                  <span className={isSelected ? 'font-medium text-ink' : ''}>{o.label}</span>
                  {o.hint && <span className="block text-[12px] text-graphite">{o.hint}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
