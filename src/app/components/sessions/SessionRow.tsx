import React, { useEffect, useRef, useState } from 'react';
import { Check, GripVertical, MoreHorizontal, NotebookPen, Pencil, Trash2 } from 'lucide-react';
import type { SessionData, SessionStatus } from '../../../utils/sessionStorage';
import { STATUS_LABELS, formatTimeAgo, statusOf } from './sessionView';
import { SessionNotes } from './SessionNotes';

const STATUS_DOT: Record<SessionStatus, string> = {
  todo: 'border border-rule-strong bg-raised',
  in_progress: 'bg-highlight border border-warn/40',
  completed: 'bg-ok',
};

const STATUS_TEXT: Record<SessionStatus, string> = {
  todo: 'text-graphite',
  in_progress: 'text-warn',
  completed: 'text-ok',
};

interface SessionRowProps {
  session: SessionData;
  isCurrent: boolean;
  notesOpen: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  draggable: boolean;
  rowProps: React.HTMLAttributes<HTMLDivElement>;
  handleProps: React.HTMLAttributes<HTMLSpanElement>;
  onOpen: () => void;
  onToggleNotes: () => void;
  onSaveNotes: (notes: string) => void;
  onRename: () => void;
  onSetStatus: (status: SessionStatus) => void;
  onDelete: () => void;
}

export const SessionRow: React.FC<SessionRowProps> = ({
  session,
  isCurrent,
  notesOpen,
  isDragging,
  isDropTarget,
  draggable,
  rowProps,
  handleProps,
  onOpen,
  onToggleNotes,
  onSaveNotes,
  onRename,
  onSetStatus,
  onDelete,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const status = statusOf(session);
  const hasNotes = Boolean(session.notes?.trim());
  const gapCount = session.segments.filter((s) => s.kind === 'gap').length;

  useEffect(() => {
    if (!menuOpen) {
      setConfirmDelete(false);
      return;
    }
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown, { passive: true });
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [menuOpen]);

  const menuItem =
    'w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm text-ink hover:bg-hover min-h-[44px] md:min-h-[34px]';

  return (
    <li className={`relative ${isDragging ? 'opacity-40' : ''}`}>
      {isDropTarget && <span className="absolute -top-px left-2 right-2 h-0.5 rounded bg-ink" aria-hidden="true" />}
      <div
        {...rowProps}
        className={`group flex items-center gap-2 rounded-md pl-1 pr-1.5 py-1 transition-colors ${
          isCurrent ? 'bg-highlight/20' : 'hover:bg-hover'
        }`}
      >
        {draggable ? (
          <span
            {...handleProps}
            className="flex h-9 w-6 shrink-0 cursor-grab items-center justify-center text-faint opacity-60 group-hover:opacity-100 touch-none active:cursor-grabbing"
            aria-hidden="true"
          >
            <GripVertical className="w-4 h-4" />
          </span>
        ) : (
          <span className="w-2 shrink-0" aria-hidden="true" />
        )}

        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-[5px] py-1.5 text-left"
          title={`Open "${session.name}"`}
        >
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[status]}`} aria-hidden="true" />
          <span className="min-w-0">
            <span className="flex items-baseline gap-2">
              <span className="truncate text-[15px] font-medium text-ink">{session.name}</span>
              {isCurrent && <span className="shrink-0 text-[12px] text-graphite">open now</span>}
            </span>
            <span className="mt-0.5 flex flex-wrap gap-x-3 text-[12.5px]">
              <span className={STATUS_TEXT[status]}>{STATUS_LABELS[status]}</span>
              {gapCount > 0 && <span className="text-graphite">{gapCount === 1 ? '1 gap' : `${gapCount} gaps`}</span>}
              <span className="text-graphite">Edited {formatTimeAgo(session.updatedAt)}</span>
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleNotes}
          className={`icon-btn shrink-0 ${hasNotes ? 'text-ink-soft' : ''} ${notesOpen ? 'bg-hover text-ink' : ''}`}
          aria-expanded={notesOpen}
          aria-label={hasNotes ? 'Notes' : 'Add notes'}
          title={hasNotes ? 'Notes' : 'Add notes'}
        >
          <NotebookPen className="w-4 h-4" />
          {hasNotes && <span className="sr-only">(has notes)</span>}
        </button>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="icon-btn"
            aria-label={`Actions for ${session.name}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-50 mt-1 min-w-[190px] rounded-md border border-rule-strong bg-raised py-1 shadow-[0_10px_30px_-14px_rgb(var(--scrim)/0.45)]"
            >
              <button role="menuitem" type="button" className={menuItem} onClick={() => { setMenuOpen(false); onRename(); }}>
                <Pencil className="w-4 h-4 text-graphite" /> Rename or move
              </button>
              <div className="my-1 border-t border-rule" />
              <p className="px-3 pt-1 pb-0.5 text-[12px] text-graphite">Mark as</p>
              {(Object.keys(STATUS_LABELS) as SessionStatus[]).map((s) => (
                <button
                  key={s}
                  role="menuitemradio"
                  aria-checked={status === s}
                  type="button"
                  className={menuItem}
                  onClick={() => {
                    onSetStatus(s);
                    setMenuOpen(false);
                  }}
                >
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[s]}`} aria-hidden="true" />
                  <span className="flex-1">{STATUS_LABELS[s]}</span>
                  {status === s && <Check className="w-4 h-4 text-ink" />}
                </button>
              ))}
              <div className="my-1 border-t border-rule" />
              <button
                role="menuitem"
                type="button"
                className={`${menuItem} ${confirmDelete ? 'bg-mark text-raised hover:bg-mark' : 'text-mark'}`}
                onClick={() => {
                  if (confirmDelete) {
                    setMenuOpen(false);
                    onDelete();
                  } else {
                    setConfirmDelete(true);
                  }
                }}
              >
                <Trash2 className="w-4 h-4" /> {confirmDelete ? 'Click again to delete' : 'Delete'}
              </button>
            </div>
          )}
        </div>
      </div>

      {notesOpen && (
        <div className="ml-9 mr-2 mt-1 mb-2 rounded-md border border-rule bg-raised px-4 py-3">
          <SessionNotes notes={session.notes ?? ''} onSave={onSaveNotes} />
        </div>
      )}
    </li>
  );
};
