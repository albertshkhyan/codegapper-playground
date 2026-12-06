import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { useSwipeToClose } from '../../../hooks/useSwipeToClose';

const LAYER_Z = { 1: 'z-50', 2: 'z-[60]', 3: 'z-[70]' } as const;

interface DialogProps {
  title: React.ReactNode;
  /** Extra content on the right of the title row, before the close button */
  actions?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Stacking level for dialogs opened from another dialog */
  layer?: 1 | 2 | 3;
  /** Content between the header and the scrolling body (e.g. search and filters) */
  toolbar?: React.ReactNode;
}

/**
 * Modal dialog in the workbook style: a sheet on a dimmed desk.
 * Bottom sheet on phones (swipe the header down to close), centered on larger screens.
 */
export const Dialog: React.FC<DialogProps> = ({
  title,
  actions,
  onClose,
  children,
  footer,
  size = 'md',
  layer = 1,
  toolbar,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const swipe = useSwipeToClose(onClose);
  useFocusTrap(true, panelRef);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 flex items-end md:items-start justify-center bg-scrim/45 md:px-6 md:pb-6 md:pt-[min(12vh,120px)] ${LAYER_Z[layer]}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onClose();
          }
        }}
        className={`flex w-full flex-col overflow-hidden border border-rule-strong bg-surface shadow-[0_20px_50px_-20px_rgb(var(--scrim)/0.5)] rounded-t-xl md:rounded-lg max-h-[92dvh] md:max-h-[calc(100dvh-min(12vh,120px)-1.5rem)] ${
          size === 'lg' ? 'md:max-w-2xl' : size === 'sm' ? 'md:max-w-md' : 'md:max-w-lg'
        }`}
      >
        <div className="shrink-0 border-b border-rule" onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-rule-strong md:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <h2 id={titleId} className="text-[17px] font-semibold text-ink">
              {title}
            </h2>
            <div className="flex items-center gap-1">
              {actions}
              <button type="button" onClick={onClose} className="icon-btn" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          {toolbar && <div className="px-5 pb-3">{toolbar}</div>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-rule px-5 py-3">{footer}</div>
        )}
      </div>
    </div>
  );
};
