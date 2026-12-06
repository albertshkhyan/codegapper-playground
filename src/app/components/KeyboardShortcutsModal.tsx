import React, { useRef } from 'react';
import { Info, X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useSwipeToClose } from '../../hooks/useSwipeToClose';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ isOpen, onClose }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, contentRef);
  const swipe = useSwipeToClose(onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/50 md:hidden"
      onClick={onClose}
      {...swipe}
    >
      <div
        ref={contentRef}
        className="bg-raised border border-rule rounded-md shadow-[0_10px_30px_-14px_rgb(var(--scrim)/0.45)] w-full max-w-sm max-h-[100dvh] overflow-hidden flex flex-col m-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-rule flex items-center justify-between flex-shrink-0">
          <h3 className="text-base font-semibold text-ink">Shortcuts &amp; About</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-graphite hover:text-ink p-2"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div>
            <div className="font-semibold text-sm text-ink mb-2">Keyboard shortcuts</div>
            <p className="text-graphite text-xs mb-3">On desktop use these; on mobile use the buttons above.</p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Ctrl</kbd>
                <span className="text-faint text-xs">/</span>
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Cmd</kbd>
                <span className="text-faint text-xs">+</span>
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Enter</kbd>
                <span className="text-ink-soft ml-2 text-xs">Check answers</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Ctrl</kbd>
                <span className="text-faint text-xs">/</span>
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Cmd</kbd>
                <span className="text-faint text-xs">+</span>
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">G</kbd>
                <span className="text-ink-soft ml-2 text-xs">Generate gaps</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Tab</kbd>
                <span className="text-ink-soft ml-2 text-xs">Navigate between gaps</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Ctrl</kbd>
                <span className="text-faint text-xs">/</span>
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Cmd</kbd>
                <span className="text-faint text-xs">+</span>
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">/</kbd>
                <span className="text-ink-soft ml-2 text-xs">Hint for the current gap (press again for more)</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Ctrl</kbd>
                <span className="text-faint text-xs">/</span>
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Cmd</kbd>
                <span className="text-faint text-xs">+</span>
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">S</kbd>
                <span className="text-ink-soft ml-2 text-xs">Save session</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-surface border border-rule-strong rounded text-xs font-mono text-ink">Esc</kbd>
                <span className="text-ink-soft ml-2 text-xs">Close modals</span>
              </div>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-4 h-4 text-graphite" />
              <div className="font-semibold text-sm text-ink">About</div>
            </div>
            <p className="text-graphite text-xs">
              CodeGapper Playground helps you learn by filling in code gaps. Generate exercises from your JavaScript code.
            </p>
            <div className="flex gap-4 mt-3 pt-3 border-t border-rule">
              <a
                href="https://github.com/albertshkhyan/codegapper-playground"
                target="_blank"
                rel="noopener noreferrer"
                className="text-graphite hover:text-ink text-xs min-h-[44px] flex items-center"
              >
                GitHub
              </a>
              <a
                href="https://buymeacoffee.com/albertahkhyan"
                target="_blank"
                rel="noopener noreferrer"
                className="text-graphite hover:text-ink text-xs min-h-[44px] flex items-center"
              >
                Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
