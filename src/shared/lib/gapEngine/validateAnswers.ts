import { isAccepted, matchAnswer } from './answerMatch';

export interface ValidationResult {
  correctCount: number;
  totalCount: number;
  correctGaps: number[];
  /** Filled but not accepted (includes closeGaps) */
  incorrectGaps: number[];
  /** Subset of incorrectGaps that look like a typo of the answer */
  closeGaps: number[];
  hint: string;
}

export function validateAnswers(
  answerKey: Record<number, string>,
  userAnswers: Record<number, string>
): ValidationResult {
  const gapIds = Object.keys(answerKey).map(Number);
  const totalCount = gapIds.length;

  const correctGaps: number[] = [];
  const incorrectGaps: number[] = [];
  const closeGaps: number[] = [];

  gapIds.forEach((gapId) => {
    const correctAnswer = answerKey[gapId] ?? '';
    const userAnswer = userAnswers[gapId] ?? '';
    if (!userAnswer.trim()) return;

    const match = correctAnswer.trim() ? matchAnswer(correctAnswer, userAnswer) : 'wrong';
    if (isAccepted(match)) {
      correctGaps.push(gapId);
    } else {
      incorrectGaps.push(gapId);
      if (match === 'close') closeGaps.push(gapId);
    }
  });

  const correctCount = correctGaps.length;

  let hint = '';
  if (totalCount === 0) {
    hint = 'No gaps to check. Generate gaps first.';
  } else if (correctCount === totalCount) {
    hint = 'Perfect! All answers are correct.';
  } else if (correctCount === 0) {
    hint = 'Try again! Review the code structure.';
  } else if (incorrectGaps.length > 0 && closeGaps.length === incorrectGaps.length) {
    hint = 'So close! Check the spelling in the highlighted gaps.';
  } else if (incorrectGaps.length > 0) {
    hint = 'Almost there! Fix the answers highlighted in red.';
  } else {
    hint = 'Fill in all the gaps to continue.';
  }

  return {
    correctCount,
    totalCount,
    correctGaps,
    incorrectGaps,
    closeGaps,
    hint,
  };
}
