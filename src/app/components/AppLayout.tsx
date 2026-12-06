import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useGapStore } from '../../store/useGapStore';
import { Header } from './Header';
import { GappedCodePanel } from './GappedCodePanel';

const CodeEditorPanel = lazy(() => import('./CodeEditorPanel').then((m) => ({ default: m.CodeEditorPanel })));
import { ResultsPanel } from './ResultsPanel';
import { ToastContainer } from './ToastContainer';
import { KeyboardShortcutsFooter } from './KeyboardShortcutsFooter';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { OfflineBanner } from './OfflineBanner';
import { InstallHintBanner } from './InstallHintBanner';
interface ToastData {
  id: string;
  message: string;
  type?: 'success' | 'error' | 'info';
}

export const AppLayout: React.FC = () => {
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isBottomPanelOpen, setIsBottomPanelOpen] = useState(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const { canInstall } = usePWAInstall();

  // Touch/swipe handling for mobile
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchEndRef = useRef<{ x: number; y: number; time: number } | null>(null);
  
  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Store refs for actions
  const checkAnswersRef = useRef<(() => void) | undefined>(undefined);
  const generateGapsRef = useRef<(() => void) | undefined>(undefined);
  const saveSessionRef = useRef<(() => void) | undefined>(undefined);
  const closeModalsRef = useRef<(() => void) | undefined>(undefined);
  const setStatus = useGapStore((s) => s.setStatus);

  const handleAllCorrect = useCallback(() => {
    setStatus('completed');
    saveSessionRef.current?.();
  }, [setStatus]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Surface gap generation failures (e.g. syntax errors) instead of failing silently
  const generateError = useGapStore((s) => s.generateError);
  const clearGenerateError = useGapStore((s) => s.clearGenerateError);
  useEffect(() => {
    if (!generateError) return;
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    setToasts((prev) => [...prev, { id, message: `Could not generate gaps: ${generateError}`, type: 'error' }]);
    clearGenerateError();
  }, [generateError, clearGenerateError]);

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modKey = isMac ? e.metaKey : e.ctrlKey;

      // Cmd/Ctrl shortcuts work everywhere, including while typing in a gap or the editor
      if (modKey && (e.key === 'Enter' || e.key === 'g' || e.key === 's')) {
        e.preventDefault();
        if (e.key === 'Enter') checkAnswersRef.current?.();
        if (e.key === 'g') generateGapsRef.current?.();
        if (e.key === 's') saveSessionRef.current?.();
        return;
      }

      // Other shortcuts are ignored while the user is typing
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' && target.getAttribute('type') === 'text' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        // Allow Tab navigation between gaps
        if (e.key === 'Tab' && target.tagName === 'INPUT') {
          // Let default Tab behavior work for gap navigation
          return;
        }
        // Allow Esc to close modals even when typing
        if (e.key === 'Escape') {
          closeModalsRef.current?.();
          return;
        }
        return;
      }

      // Esc: Close modals
      if (e.key === 'Escape') {
        if (closeModalsRef.current) {
          closeModalsRef.current();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Swipe gesture handler for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    
    const touch = e.changedTouches[0];
    touchEndRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };

    const deltaX = touchEndRef.current.x - touchStartRef.current.x;
    const deltaY = touchEndRef.current.y - touchStartRef.current.y;
    const deltaTime = touchEndRef.current.time - touchStartRef.current.time;

    // Swipe detection: horizontal swipe > 50px, vertical < 30px, time < 300ms
    if (Math.abs(deltaX) > 50 && Math.abs(deltaY) < 30 && deltaTime < 300) {
      // Swipe right: open panel
      if (deltaX > 0 && !isLeftPanelOpen) {
        setIsLeftPanelOpen(true);
      }
      // Swipe left: close panel
      else if (deltaX < 0 && isLeftPanelOpen) {
        setIsLeftPanelOpen(false);
      }
    }

    touchStartRef.current = null;
    touchEndRef.current = null;
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-canvas relative">
      <Header 
        onShowToast={showToast} 
        onSaveSessionRef={(ref) => { saveSessionRef.current = ref; }}
        onCloseModalsRef={(ref) => { closeModalsRef.current = ref; }}
        onOpenHelp={() => setIsShortcutsModalOpen(true)}
      />
      <OfflineBanner />
      <InstallHintBanner canInstall={canInstall} />
      <div 
        className="flex-1 flex flex-col overflow-y-auto p-2 md:p-4 min-h-0"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex flex-col max-w-[1400px] w-full mx-auto relative">
          <div 
            className="flex flex-col md:flex-row gap-2 md:gap-4 mb-4 min-h-0 shrink-0" 
            style={{
              // header (56) + page padding + footer row: keep the workspace inside one screen
              minHeight: isMobile ? 300 : 'calc(100dvh - 150px)',
              height: isMobile ? 'calc(100dvh - 160px)' : 'calc(100dvh - 150px)',
            }}
          >
            <div 
              className="transition-all duration-300 ease-in-out motion-reduce:duration-0 min-h-0"
              style={{
                ...(isMobile
                  ? {
                      width: '100%',
                      flex: isLeftPanelOpen ? '0.8 1 0' : '0 0 48px',
                      minHeight: isLeftPanelOpen ? 300 : 48,
                    }
                  : {
                      width: isLeftPanelOpen ? 'calc(50% - 8px)' : 48,
                      minWidth: isLeftPanelOpen ? undefined : 48,
                      flex: '0 0 auto',
                      alignSelf: 'stretch',
                      height: '100%',
                    }),
              }}
            >
              <Suspense fallback={<div className="panel h-full min-h-[300px]" />}>
                <CodeEditorPanel 
                  isOpen={isLeftPanelOpen}
                  onToggle={() => setIsLeftPanelOpen(!isLeftPanelOpen)}
                />
              </Suspense>
            </div>
            <div
              className="transition-all duration-300 ease-in-out motion-reduce:duration-0 min-h-0 min-w-0"
              style={{
                ...(isMobile
                  ? {
                      width: '100%',
                      flex: isBottomPanelOpen ? '1.5 1 0' : '0 0 48px',
                      minHeight: isBottomPanelOpen ? 380 : 48,
                    }
                  : {
                      flex: isBottomPanelOpen ? '1 1 0' : '0 0 48px',
                      minWidth: isBottomPanelOpen ? undefined : 48,
                      alignSelf: 'stretch',
                      height: '100%',
                    }),
              }}
            >
              <div className="flex flex-col h-full min-h-0">
                <div className="flex-1 min-h-0">
                  <GappedCodePanel
                    isOpen={isBottomPanelOpen}
                    onToggle={() => setIsBottomPanelOpen(!isBottomPanelOpen)}
                    ref={(instance) => {
                      if (instance) {
                        generateGapsRef.current = instance.generateGaps;
                      }
                    }}
                  />
                </div>
                {isBottomPanelOpen && (
                  <ResultsPanel
                    ref={(instance) => {
                      if (instance) {
                        checkAnswersRef.current = instance.checkAnswers;
                      }
                    }}
                    onAllCorrect={handleAllCorrect}
                  />
                )}
              </div>
            </div>
          </div>
          <div className="relative pb-4">
            <KeyboardShortcutsFooter />
          </div>
        </div>
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <KeyboardShortcutsModal isOpen={isShortcutsModalOpen} onClose={() => setIsShortcutsModalOpen(false)} />
    </div>
  );
};
