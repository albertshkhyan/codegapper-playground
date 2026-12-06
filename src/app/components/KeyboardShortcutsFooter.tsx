import React from 'react';

const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);
const MOD = isMac ? '⌘' : 'Ctrl';

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: [MOD, 'Enter'], label: 'Check answers' },
  { keys: [MOD, 'G'], label: 'New gaps' },
  { keys: ['Enter'], label: 'Next gap' },
  { keys: ['Shift', 'Enter'], label: 'Previous gap' },
  { keys: [MOD, '/'], label: 'Hint' },
  { keys: [MOD, 'S'], label: 'Save' },
];

export const KeyboardShortcutsFooter: React.FC = () => (
  <footer
    aria-label="Keyboard shortcuts"
    className="hidden md:flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-1 text-[13px] text-graphite"
  >
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {SHORTCUTS.map(({ keys, label }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className="flex items-center gap-0.5">
            {keys.map((k) => (
              <kbd key={k} className="key">
                {k}
              </kbd>
            ))}
          </span>
          <span>{label}</span>
        </li>
      ))}
    </ul>
    <p>
      Gaps are generated from JavaScript.{' '}
      <a
        href="https://github.com/albertshkhyan/codegapper-playground"
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-rule-strong underline-offset-2 hover:text-ink hover:decoration-ink"
      >
        Source on GitHub
      </a>
    </p>
  </footer>
);
