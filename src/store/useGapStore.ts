import { create } from 'zustand';
import type { SessionStatus } from '../utils/sessionStorage';
import { validateAnswers as validateAnswersPure, type ValidationResult } from '../shared/lib/gapEngine/validateAnswers';
import type { Segment } from '../shared/lib/gapEngine/types';
import type { GapSettings } from '../shared/lib/gapEngine/settings';
import { defaultGapSettings } from '../shared/lib/gapEngine/settings';
import { DEFAULT_LANGUAGE } from '../shared/constants/languages';
import type { HintLevel } from '../shared/lib/gapEngine/hints';

interface GapStore {
  inputCode: string;
  segments: Segment[];
  answerKey: Record<number, string>;
  userAnswers: Record<number, string>;
  gapSettings: GapSettings;
  status: SessionStatus;
  hasChecked: boolean;
  /** Whether the answer key is revealed on the worksheet */
  showAnswers: boolean;
  /** Hint level per gap: 1 = first letter, 2 = length too, 3 = whole answer */
  hints: Record<number, HintLevel>;
  /** Last gap the learner was in, so the Hint button knows where to help */
  activeGapId: number | null;
  selectedLanguage: string;
  /** Message from the last failed gap generation; null when it succeeded. */
  generateError: string | null;

  setInputCode: (code: string) => void;
  generateGaps: () => void;
  setUserAnswer: (gapId: number, value: string) => void;
  setGapSettings: (settings: GapSettings) => void;
  setStatus: (status: SessionStatus) => void;
  resetGapSettings: () => void;
  setHasChecked: (checked: boolean) => void;
  setShowAnswers: (show: boolean) => void;
  /** Raise the hint level of a gap by one (up to the whole answer) */
  takeHint: (gapId: number) => void;
  setActiveGapId: (gapId: number | null) => void;
  setSelectedLanguage: (language: string) => void;
  clearGenerateError: () => void;
  validateAnswers: () => ValidationResult;
  reset: () => void;
}

const initialState = {
  inputCode: '',
  segments: [] as Segment[],
  answerKey: {},
  userAnswers: {},
  gapSettings: defaultGapSettings,
  status: 'todo' as SessionStatus,
  hasChecked: false,
  showAnswers: false,
  hints: {} as Record<number, HintLevel>,
  activeGapId: null as number | null,
  selectedLanguage: DEFAULT_LANGUAGE,
  generateError: null as string | null,
};

export type { HintLevel };

export const useGapStore = create<GapStore>((set, get) => ({
  ...initialState,

  setInputCode: (code: string) => {
    set({ inputCode: code });
  },

  generateGaps: () => {
    const { inputCode, gapSettings } = get();

    if (!inputCode.trim()) {
      return;
    }

    import('../shared/lib/gapEngine').then(({ generateGaps: runGenerateGaps }) => {
      try {
        const { segments, answerKey } = runGenerateGaps(inputCode, gapSettings);
        set({
          segments,
          answerKey,
          userAnswers: {},
          hasChecked: false,
          showAnswers: false,
          hints: {},
          activeGapId: null,
          generateError: null,
        });
      } catch (error) {
        console.error('Failed to generate gaps:', error);
        const message = error instanceof Error ? error.message : String(error);
        set({ generateError: message });
      }
    });
  },

  setGapSettings: (settings: GapSettings) => {
    set({ gapSettings: settings });
  },

  setStatus: (status: SessionStatus) => {
    set({ status });
  },

  resetGapSettings: () => {
    set({ gapSettings: defaultGapSettings });
  },

  setUserAnswer: (gapId: number, value: string) => {
    set((state) => ({
      userAnswers: {
        ...state.userAnswers,
        // Keep the raw value so users can type spaces (e.g. 'hello world');
        // validateAnswers trims and normalizes when comparing.
        [gapId]: value,
      },
    }));
  },

  setHasChecked: (checked: boolean) => {
    set({ hasChecked: checked });
  },

  setShowAnswers: (show: boolean) => {
    set({ showAnswers: show });
  },

  takeHint: (gapId: number) => {
    set((state) => {
      if (!(gapId in state.answerKey)) return state;
      const level = Math.min(3, (state.hints[gapId] ?? 0) + 1) as HintLevel;
      return { hints: { ...state.hints, [gapId]: level } };
    });
  },

  setActiveGapId: (gapId: number | null) => {
    set({ activeGapId: gapId });
  },

  setSelectedLanguage: (language: string) => {
    set({ selectedLanguage: language });
  },

  clearGenerateError: () => {
    set({ generateError: null });
  },

  validateAnswers: () => {
    const { answerKey, userAnswers } = get();
    return validateAnswersPure(answerKey, userAnswers);
  },

  reset: () => {
    set(initialState);
  },
}));
