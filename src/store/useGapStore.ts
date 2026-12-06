import { create } from 'zustand';
import type { SessionStatus } from '../utils/sessionStorage';
import { validateAnswers as validateAnswersPure } from '../shared/lib/gapEngine/validateAnswers';
import type { Segment } from '../shared/lib/gapEngine/types';
import type { GapSettings } from '../shared/lib/gapEngine/settings';
import { defaultGapSettings } from '../shared/lib/gapEngine/settings';
import { DEFAULT_LANGUAGE } from '../shared/constants/languages';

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
  setSelectedLanguage: (language: string) => void;
  clearGenerateError: () => void;
  validateAnswers: () => {
    correctCount: number;
    totalCount: number;
    correctGaps: number[];
    incorrectGaps: number[];
    hint: string;
  };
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
  selectedLanguage: DEFAULT_LANGUAGE,
  generateError: null as string | null,
};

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
        // validateAnswers trims when comparing.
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
