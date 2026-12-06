import { useEffect, useImperativeHandle, forwardRef, useState } from 'react';
import { useGapStore } from '../../store/useGapStore';
import { useGapStates, focusGap, type GapState } from './worksheetState';

export interface ResultsPanelHandle {
  checkAnswers: () => void;
  expandAnswers: () => void;
}

export interface ResultsPanelProps {
  onAllCorrect?: () => void;
}

const SEGMENT_STYLES: Record<GapState, string> = {
  empty: 'bg-rule',
  filled: 'bg-ink-soft',
  correct: 'bg-ok',
  close: 'bg-warn',
  wrong: 'bg-mark',
};

const STATE_LABEL: Record<GapState, string> = {
  empty: 'empty',
  filled: 'filled in',
  correct: 'correct',
  close: 'almost, check the spelling',
  wrong: 'incorrect',
};

export const ResultsPanel = forwardRef<ResultsPanelHandle, ResultsPanelProps>(({ onAllCorrect }, ref) => {
  const validateAnswers = useGapStore((state) => state.validateAnswers);
  const answerKey = useGapStore((state) => state.answerKey);
  const hasChecked = useGapStore((state) => state.hasChecked);
  const setHasChecked = useGapStore((state) => state.setHasChecked);
  const showAnswers = useGapStore((state) => state.showAnswers);
  const setShowAnswers = useGapStore((state) => state.setShowAnswers);
  const userAnswers = useGapStore((state) => state.userAnswers);
  const states = useGapStates();
  // Re-key the marks on every check so the grading animation replays
  const [checkRound, setCheckRound] = useState(0);

  const gapIds = Object.keys(answerKey).map(Number).sort((a, b) => a - b);
  const totalCount = gapIds.length;
  const filledCount = gapIds.filter((id) => userAnswers[id]?.trim()).length;
  const result = hasChecked ? validateAnswers() : null;
  const correctCount = result?.correctCount ?? 0;

  useEffect(() => {
    if (hasChecked && totalCount > 0 && correctCount === totalCount) {
      onAllCorrect?.();
    }
  }, [hasChecked, correctCount, totalCount, onAllCorrect]);

  const handleCheckAnswers = () => {
    if (totalCount === 0) return;
    setHasChecked(true);
    setCheckRound((n) => n + 1);
  };

  useImperativeHandle(ref, () => ({
    checkAnswers: handleCheckAnswers,
    expandAnswers: () => setShowAnswers(true),
  }));

  if (totalCount === 0) return null;

  let headline: string;
  let detail: string;
  if (result) {
    headline = correctCount === totalCount ? 'All correct' : `${correctCount} of ${totalCount} correct`;
    detail =
      correctCount === totalCount
        ? 'Generate new gaps to practise again.'
        : result.incorrectGaps.length > 0 && result.closeGaps.length === result.incorrectGaps.length
          ? 'Nearly: check the spelling where it’s underlined.'
          : result.closeGaps.length > 0
            ? 'Crossed out: wrong. Underlined: check the spelling.'
            : result.incorrectGaps.length > 0
              ? 'Fix the answers crossed out in red.'
          : 'Fill in the rest, then check again.';
  } else {
    headline = `${filledCount} of ${totalCount} filled`;
    detail = 'Enter moves to the next gap.';
  }

  return (
    <section
      aria-label="Results"
      className="panel mt-2 md:mt-3 px-3 md:px-4 py-2.5 md:py-3 flex flex-wrap md:flex-nowrap items-center gap-x-3 gap-y-2.5 md:gap-5"
    >
      <div className="min-w-0 flex-1 md:flex-none md:w-48" aria-live="polite">
        <p
          className={`text-[17px] font-semibold leading-tight ${
            result && correctCount === totalCount ? 'text-ok' : 'text-ink'
          }`}
        >
          {headline}
        </p>
        <p className="hidden sm:block mt-0.5 text-[13px] text-graphite leading-snug">{detail}</p>
      </div>

      {/* One segment per gap, in reading order. Stays on one line however many gaps there are. */}
      <ol
        className="order-last md:order-none basis-full md:basis-auto flex-1 min-w-0 flex items-center gap-[3px]"
        aria-label="Gaps"
      >
        {gapIds.map((id, index) => {
          const state = states[id] ?? 'empty';
          const graded = state === 'correct' || state === 'close' || state === 'wrong';
          return (
            <li key={`${checkRound}-${id}`} className="flex-1 min-w-[6px] max-w-12">
              <button
                type="button"
                onClick={() => focusGap(document.querySelector('[data-worksheet]'), id)}
                className="group w-full py-2 -my-2 block"
                aria-label={`Go to gap ${id}, ${STATE_LABEL[state]}`}
                title={`Gap ${id}: ${STATE_LABEL[state]}`}
              >
                <span
                  className={`block h-2 rounded-[2px] transition-colors group-hover:opacity-80 ${SEGMENT_STYLES[state]} ${
                    graded && checkRound > 0 ? 'grade-seg' : ''
                  }`}
                  style={graded ? { animationDelay: `${index * 35}ms` } : undefined}
                />
              </button>
            </li>
          );
        })}
      </ol>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setShowAnswers(!showAnswers)}
          className="btn-quiet"
          aria-pressed={showAnswers}
          title={showAnswers ? 'Hide the answers' : 'Write the answers above the gaps'}
        >
          <span className="sm:hidden">Answers</span>
          <span className="hidden sm:inline">{showAnswers ? 'Hide answers' : 'Show answers'}</span>
        </button>
        <button
          type="button"
          onClick={handleCheckAnswers}
          className="btn-primary"
          title="Check answers (Ctrl/Cmd + Enter)"
        >
          <span className="sm:hidden">Check</span>
          <span className="hidden sm:inline">Check answers</span>
        </button>
      </div>
    </section>
  );
});

ResultsPanel.displayName = 'ResultsPanel';
