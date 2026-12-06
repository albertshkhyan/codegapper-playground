import { useState, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { SlidersHorizontal, ChevronUp, ChevronDown, Maximize2, X, RefreshCw } from 'lucide-react';
import { useGapStore } from '../../store/useGapStore';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { GapSettingsPanel } from './GapSettingsPanel';
import { Worksheet } from './Worksheet';
import { loadPrismLanguage } from '../../shared/utils/prismLoader';

export interface GappedCodePanelHandle {
  generateGaps: () => void;
}

interface GappedCodePanelProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const GappedCodePanel = forwardRef<GappedCodePanelHandle, GappedCodePanelProps>(({ isOpen, onToggle }, ref) => {
  const segments = useGapStore((state) => state.segments);
  const answerKey = useGapStore((state) => state.answerKey);
  const inputCode = useGapStore((state) => state.inputCode);
  const generateGaps = useGapStore((state) => state.generateGaps);
  const selectedLanguage = useGapStore((state) => state.selectedLanguage);

  const [isGapSettingsOpen, setIsGapSettingsOpen] = useState(false);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const fullscreenModalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isFullscreenOpen, fullscreenModalRef);

  const gapCount = Object.keys(answerKey).length;
  const hasWorksheet = segments.length > 0;
  const canGenerate = inputCode.trim().length > 0;

  useEffect(() => {
    if (!isFullscreenOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreenOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isFullscreenOpen]);

  useEffect(() => {
    loadPrismLanguage(selectedLanguage).catch(console.error);
  }, [selectedLanguage]);

  useImperativeHandle(ref, () => ({ generateGaps }));

  const handleApplyAndGenerate = () => {
    setIsGapSettingsOpen(false);
    generateGaps();
  };

  const toggleButton = (
    <button
      type="button"
      onClick={onToggle}
      style={{ left: '50%', top: isOpen ? '100%' : '50%' }}
      className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 w-12 bg-surface hover:bg-hover border border-rule-strong flex items-center justify-center text-graphite touch-manipulation min-h-[44px] md:hidden ${
        isOpen ? 'rounded-t-md' : 'rounded-md'
      }`}
      aria-label={isOpen ? 'Collapse worksheet' : 'Expand worksheet'}
      aria-expanded={isOpen}
    >
      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
    </button>
  );

  return (
    <div className="panel flex flex-col h-full min-h-0 relative overflow-visible">
      {toggleButton}
      {isOpen && (
        <div className="flex flex-col flex-1 min-h-0 h-full">
          <div className="panel-header">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="panel-title">Worksheet</h2>
              {hasWorksheet && (
                <span className="hidden sm:inline text-sm text-graphite truncate">
                  {gapCount === 1 ? '1 gap' : `${gapCount} gaps`}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsGapSettingsOpen(true)}
                className="btn-quiet"
                title="Choose what gets blanked out and how many gaps"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span className="hidden lg:inline">Gap settings</span>
              </button>
              {hasWorksheet && (
                <button
                  type="button"
                  onClick={() => setIsFullscreenOpen(true)}
                  className="icon-btn"
                  title="Open worksheet full screen"
                  aria-label="Open worksheet full screen"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={generateGaps}
                disabled={!canGenerate}
                className={hasWorksheet ? 'btn-secondary ml-1' : 'btn-primary ml-1'}
                title="Generate gaps (Ctrl/Cmd + G)"
              >
                {hasWorksheet && <RefreshCw className="w-3.5 h-3.5" />}
                {hasWorksheet ? 'New gaps' : 'Generate gaps'}
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-auto rounded-b-md bg-raised">
            {hasWorksheet ? (
              <Worksheet idPrefix="inline" />
            ) : (
              <div className="worksheet h-full flex items-center">
                <div className="pl-[4.5rem] pr-8 max-w-md">
                  <p className="text-[17px] text-ink leading-snug">
                    {canGenerate ? 'Your worksheet will appear here.' : 'Start with some JavaScript.'}
                  </p>
                  <p className="mt-2 text-sm text-graphite leading-relaxed">
                    {canGenerate
                      ? 'Generate gaps to blank out parts of your code, then fill them back in from memory.'
                      : 'Paste or write code in the editor, then generate gaps to turn it into an exercise.'}
                  </p>
                  {canGenerate && (
                    <button type="button" onClick={generateGaps} className="btn-primary mt-5">
                      Generate gaps
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <GapSettingsPanel
            isOpen={isGapSettingsOpen}
            onClose={() => setIsGapSettingsOpen(false)}
            onApply={handleApplyAndGenerate}
          />
        </div>
      )}

      {isFullscreenOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-canvas p-2 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Worksheet, full screen"
        >
          <div
            ref={fullscreenModalRef}
            className="panel flex flex-col flex-1 min-h-0 w-full max-w-[1100px] mx-auto overflow-hidden"
          >
            <div className="panel-header">
              <h2 className="panel-title">Worksheet</h2>
              <button
                type="button"
                onClick={() => setIsFullscreenOpen(false)}
                className="icon-btn"
                aria-label="Close full screen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-auto bg-raised">
              <Worksheet idPrefix="fullscreen" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

GappedCodePanel.displayName = 'GappedCodePanel';
