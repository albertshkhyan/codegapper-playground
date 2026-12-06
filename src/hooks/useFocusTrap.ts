import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Traps focus inside the container ref. On mount, focuses the first focusable element
 * (unless something inside already took focus, e.g. an autoFocus input) and cycles
 * Tab/Shift+Tab within the container. On unmount, restores focus to the previously
 * focused element.
 */
export function useFocusTrap(active: boolean, containerRef: React.RefObject<HTMLElement | null>) {
  // Captured during the first render, before any autoFocus inside the container runs
  const previousActiveElement = useRef<HTMLElement | null>(
    typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null
  );

  const pendingRestore = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!active || !containerRef.current) return;
    const container = containerRef.current;
    // A restore scheduled by the previous cleanup (StrictMode re-run, dependency change) is no longer wanted
    if (pendingRestore.current) {
      clearTimeout(pendingRestore.current);
      pendingRestore.current = null;
    }

    const focusables = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);

    if (!container.contains(document.activeElement)) {
      previousActiveElement.current = document.activeElement as HTMLElement | null;
      focusables()[0]?.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      const previous = previousActiveElement.current;
      // Deferred so a re-run can cancel it; skipped if something else already took focus
      pendingRestore.current = setTimeout(() => {
        pendingRestore.current = null;
        const current = document.activeElement;
        if (!current || current === document.body || container.contains(current)) previous?.focus();
      }, 0);
    };
  }, [active, containerRef]);
}
