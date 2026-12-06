import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { useTheme } from '../../hooks/useTheme';
import { defineEditorThemes, EDITOR_THEME, EDITOR_FONT } from '../../shared/lib/editorThemes';
import { ChevronLeft, ChevronRight, AlertTriangle, Maximize2, X, Copy, Check } from 'lucide-react';
import { useGapStore } from '../../store/useGapStore';
import { SUPPORTED_LANGUAGES } from '../../shared/constants/languages';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { Select } from './ui/Select';

interface CodeEditorPanelProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  isOpen,
  onToggle,
}) => {
  const inputCode = useGapStore((state) => state.inputCode);
  const setInputCode = useGapStore((state) => state.setInputCode);
  const selectedLanguage = useGapStore((state) => state.selectedLanguage);
  const setSelectedLanguage = useGapStore((state) => state.setSelectedLanguage);

  const { theme } = useTheme();
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const fullscreenModalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isFullscreenOpen, fullscreenModalRef);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inputCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isFullscreenOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreenOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isFullscreenOpen]);

  const editorOptions = {
    readOnly: false,
    lineNumbers: 'on' as const,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 14,
    lineHeight: 22,
    fontFamily: EDITOR_FONT,
    wordWrap: 'on' as const,
    automaticLayout: true,
    renderLineHighlight: 'line' as const,
    padding: { top: 14, bottom: 14 },
    overviewRulerBorder: false,
    hideCursorInOverviewRuler: true,
    scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
  };

  const languageOptions = SUPPORTED_LANGUAGES.map((lang) => ({
    value: lang.value,
    label: lang.label,
    hint: lang.value === 'javascript' ? 'Gaps and highlighting' : 'Highlighting only',
  }));

  const languageSelect = (
    <Select
      value={selectedLanguage}
      options={languageOptions}
      onChange={setSelectedLanguage}
      label="Language"
      align="end"
      title="Gaps can only be generated for JavaScript"
    />
  );

  const copyButton = (
    <button
      type="button"
      onClick={handleCopy}
      className="icon-btn"
      title={copied ? 'Copied' : 'Copy code'}
      aria-label={copied ? 'Copied' : 'Copy code'}
    >
      {copied ? <Check className="w-4 h-4 text-ok" /> : <Copy className="w-4 h-4" />}
    </button>
  );

  return (
    <div className="panel flex flex-col h-full min-h-0 relative overflow-visible">
      <button
        type="button"
        onClick={onToggle}
        className={`absolute top-1/2 -translate-y-1/2 z-30 w-7 h-12 bg-surface hover:bg-hover border border-rule-strong flex items-center justify-center text-graphite hover:text-ink touch-manipulation min-h-[44px] ${
          isOpen ? 'right-0 translate-x-1/2 rounded-md' : 'left-1/2 -translate-x-1/2 rounded-md'
        }`}
        aria-label={isOpen ? 'Collapse code editor' : 'Expand code editor'}
        aria-expanded={isOpen}
      >
        {isOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>

      {isOpen && (
        <div className="flex flex-col flex-1 min-h-0">
          <div className="panel-header">
            <h2 className="panel-title">Your code</h2>
            <div className="flex items-center gap-1">
              {languageSelect}
              {copyButton}
              <button
                type="button"
                onClick={() => setIsFullscreenOpen(true)}
                className="icon-btn"
                title="Open editor full screen"
                aria-label="Open editor full screen"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          {selectedLanguage !== 'javascript' && (
            <div className="flex items-start gap-2 px-4 py-2 border-b border-rule bg-highlight/25 text-[13px] text-ink-soft">
              <AlertTriangle className="w-4 h-4 mt-px shrink-0 text-warn" />
              <span>Gaps can only be generated for JavaScript. Other languages get syntax highlighting only.</span>
            </div>
          )}
          <div className="flex-1 min-h-0 rounded-b-md overflow-hidden bg-raised">
            <Editor
              height="100%"
              language={selectedLanguage}
              value={inputCode}
              onChange={(value) => setInputCode(value || '')}
              beforeMount={defineEditorThemes}
              theme={EDITOR_THEME[theme]}
              options={editorOptions}
              loading={<div className="h-full w-full bg-raised" />}
            />
          </div>
        </div>
      )}

      {isFullscreenOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-canvas p-2 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Code editor, full screen"
        >
          <div
            ref={fullscreenModalRef}
            className="panel flex flex-col flex-1 min-h-0 w-full max-w-[1100px] mx-auto overflow-hidden"
          >
            <div className="panel-header">
              <h2 className="panel-title">Your code</h2>
              <div className="flex items-center gap-1">
                {languageSelect}
                {copyButton}
                <button
                  type="button"
                  onClick={() => setIsFullscreenOpen(false)}
                  className="icon-btn"
                  aria-label="Close full screen"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 bg-raised">
              <Editor
                height="100%"
                language={selectedLanguage}
                value={inputCode}
                onChange={(value) => setInputCode(value ?? '')}
                beforeMount={defineEditorThemes}
                theme={EDITOR_THEME[theme]}
                options={editorOptions}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
