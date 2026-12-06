import { useMemo } from 'react';
import { useGapStore } from '../../store/useGapStore';

export type GapState = 'empty' | 'filled' | 'correct' | 'close' | 'wrong';

export function useGapStates(): Record<number, GapState> {
  const segments = useGapStore((s) => s.segments);
  const userAnswers = useGapStore((s) => s.userAnswers);
  const hasChecked = useGapStore((s) => s.hasChecked);
  const validateAnswers = useGapStore((s) => s.validateAnswers);

  return useMemo(() => {
    const result = hasChecked ? validateAnswers() : null;
    const states: Record<number, GapState> = {};
    for (const s of segments) {
      if (s.kind !== 'gap') continue;
      const filled = Boolean(userAnswers[s.id]?.trim());
      if (result?.correctGaps.includes(s.id)) states[s.id] = 'correct';
      else if (result?.closeGaps.includes(s.id)) states[s.id] = 'close';
      else if (result?.incorrectGaps.includes(s.id)) states[s.id] = 'wrong';
      else states[s.id] = filled ? 'filled' : 'empty';
    }
    return states;
    // validateAnswers reads the same store values listed here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segments, userAnswers, hasChecked]);
}

/** Move focus between gaps in reading order. */
export function focusGap(container: HTMLElement | null, gapId: number) {
  const input = container?.querySelector<HTMLInputElement>(`input[data-gap-id="${gapId}"]`);
  if (input) {
    input.focus();
    input.select();
  }
}
