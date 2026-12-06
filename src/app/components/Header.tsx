import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { Plus, Save, FolderOpen, Download, Heart, MoreVertical, Sun, Moon, HelpCircle } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useGapStore } from '../../store/useGapStore';
import { useSessionStore } from '../../store/useSessionStore';
import { SessionModal } from './SessionModal';
import { sessionStorage, type SessionData } from '../../utils/sessionStorage';
import { defaultGapSettings } from '../../shared/lib/gapEngine/settings';

const SessionList = lazy(() => import('./sessions/SessionList').then((m) => ({ default: m.SessionList })));

interface HeaderProps {
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
  onSaveSessionRef?: (ref: () => void) => void;
  onCloseModalsRef?: (ref: () => void) => void;
  /** Opens the shortcuts & about sheet (mobile) */
  onOpenHelp?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onShowToast, onSaveSessionRef, onCloseModalsRef, onOpenHelp }) => {
  const [isNewSessionModalOpen, setIsNewSessionModalOpen] = useState(false);
  const [isSessionListOpen, setIsSessionListOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMoreMenuOpen]);
  
  const inputCode = useGapStore((state) => state.inputCode);
  const segments = useGapStore((state) => state.segments);
  const answerKey = useGapStore((state) => state.answerKey);
  const userAnswers = useGapStore((state) => state.userAnswers);
  const gapSettings = useGapStore((state) => state.gapSettings);
  const status = useGapStore((state) => state.status);
  const generateGaps = useGapStore((state) => state.generateGaps);
  const setInputCode = useGapStore((state) => state.setInputCode);
  const setGapSettings = useGapStore((state) => state.setGapSettings);
  const setStatus = useGapStore((state) => state.setStatus);
  const reset = useGapStore((state) => state.reset);
  
  const { canInstall, install } = usePWAInstall();
  const { theme, toggleTheme } = useTheme();
  const currentSessionId = useSessionStore((state) => state.currentSessionId);
  const sessions = useSessionStore((state) => state.sessions);
  const createSession = useSessionStore((state) => state.createSession);
  const saveCurrentSession = useSessionStore((state) => state.saveCurrentSession);
  const loadSessions = useSessionStore((state) => state.loadSessions);
  const setCurrentSessionId = useSessionStore((state) => state.setCurrentSessionId);
  
  // Get current session name
  const currentSession = currentSessionId 
    ? sessions.find(s => s.id === currentSessionId)
    : null;
  
  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const generateDefaultSessionName = useCallback((): string => {
    const currentSessions = useSessionStore.getState().sessions;
    const sessionCount = currentSessions.length;
    let sessionNumber = sessionCount + 1;
    let name = `Session #${sessionNumber}`;
    
    // Check if name exists and increment until we find an available one
    while (currentSessions.some(s => s.name === name)) {
      sessionNumber++;
      name = `Session #${sessionNumber}`;
    }
    
    return name;
  }, []);

  const handleSaveSession = useCallback(() => {
    let sessionId = currentSessionId;
    let isNewSession = false;
    
    // If no current session, create a new one with default name
    if (!sessionId) {
      const defaultName = generateDefaultSessionName();
      sessionId = createSession(defaultName);
      setStatus('todo');
      isNewSession = true;
    }

    // Save current state to session
    const savedId = saveCurrentSession({
      inputCode,
      segments,
      answerKey,
      userAnswers,
      gapSettings,
      status,
    });

    if (savedId) {
      const session = useSessionStore.getState().sessions.find(s => s.id === savedId);
      if (isNewSession) {
        onShowToast?.(`Session "${session?.name || 'Untitled'}" saved`, 'success');
      } else {
        onShowToast?.(`Session "${session?.name || 'Untitled'}" saved`, 'success');
      }
    }
  }, [currentSessionId, inputCode, segments, answerKey, userAnswers, gapSettings, status, createSession, saveCurrentSession, setStatus, generateDefaultSessionName, onShowToast]);

  // Close all modals function
  const handleCloseModals = useCallback(() => {
    setIsNewSessionModalOpen(false);
    setIsSessionListOpen(false);
  }, []);

  // Expose functions via ref callbacks
  useEffect(() => {
    if (onSaveSessionRef) {
      onSaveSessionRef(handleSaveSession);
    }
  }, [onSaveSessionRef, handleSaveSession]);

  useEffect(() => {
    if (onCloseModalsRef) {
      onCloseModalsRef(handleCloseModals);
    }
  }, [onCloseModalsRef, handleCloseModals]);

  const handleNewSession = () => {
    setIsNewSessionModalOpen(true);
  };

  const handleCreateSession = (sessionId: string, sessionName: string) => {
    setCurrentSessionId(sessionId);
    setStatus('todo');

    // Save current state to new session
    saveCurrentSession({
      inputCode,
      segments,
      answerKey,
      userAnswers,
      gapSettings,
      status,
    });

    onShowToast?.(`Session "${sessionName}" created`, 'success');
  };

  const handleLoadSession = (session: SessionData) => {
    // Restore all session data
    setInputCode(session.inputCode);
    setGapSettings(session.gapSettings ?? defaultGapSettings);
    setStatus('in_progress');

    // Restore segments and answerKey directly (if they exist)
    if (session.segments && session.segments.length > 0) {
      useGapStore.setState({
        segments: session.segments,
        answerKey: session.answerKey,
        userAnswers: session.userAnswers || {},
        hasChecked: false,
        showAnswers: false,
        hints: {},
        activeGapId: null,
      });
    } else {
      setTimeout(() => {
        generateGaps();
      }, 100);
    }

    setCurrentSessionId(session.id);

    // Persist session with in_progress when loaded
    sessionStorage.save({
      ...session,
      status: 'in_progress',
      updatedAt: new Date().toISOString(),
    });
    loadSessions();

    onShowToast?.(`Session "${session.name}" loaded`, 'success');
  };

  const menuItem = 'w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm text-ink hover:bg-hover min-h-[44px]';

  return (
    <>
      <header className="sticky top-0 z-20 h-14 border-b border-rule bg-surface/95 backdrop-blur-sm">
        <div className="h-full max-w-[1400px] mx-auto flex items-center justify-between gap-3 px-3 md:px-4">
          <div className="flex items-center gap-2 min-w-0">
            <a
              href="/"
              className="flex items-center gap-2 min-h-[44px] shrink-0 rounded-[5px]"
              title="Start over with an empty workspace"
              onClick={(e) => {
                e.preventDefault();
                reset();
                onShowToast?.('Workspace cleared', 'info');
              }}
            >
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0">
                <rect x="1" y="1" width="20" height="20" rx="4" className="fill-ink" />
                <rect x="5" y="7" width="12" height="1.6" rx="0.8" className="fill-on-ink" opacity="0.55" />
                <rect x="5" y="12.5" width="7" height="3.2" rx="0.6" className="fill-highlight" />
              </svg>
              <span className="text-[17px] font-semibold tracking-[-0.01em] text-ink">CodeGapper</span>
            </a>
            {currentSession && (
              <>
                <span className="hidden sm:inline text-rule-strong select-none" aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => setIsSessionListOpen(true)}
                  className="hidden sm:inline-flex min-w-0 items-center rounded-[5px] px-1.5 py-1 text-sm text-ink-soft hover:bg-hover hover:text-ink"
                  title={`Current session: ${currentSession.name}`}
                >
                  <span className="truncate max-w-[220px]">{currentSession.name}</span>
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={handleNewSession} className="btn-quiet hidden sm:inline-flex" title="Start a new session">
              <Plus className="w-4 h-4" />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSessionListOpen(true)}
              className="btn-quiet hidden sm:inline-flex"
              title="Browse saved sessions"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Sessions</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSession}
              className="btn-secondary hidden sm:inline-flex ml-1"
              title="Save session (Ctrl/Cmd + S)"
            >
              <Save className="w-4 h-4" />
              <span>Save</span>
            </button>

            <span className="hidden sm:block w-px h-5 bg-rule mx-1.5" aria-hidden="true" />

            {canInstall && (
              <button type="button" onClick={install} className="icon-btn hidden sm:inline-flex" title="Install app" aria-label="Install app">
                <Download className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="icon-btn"
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <a
              href="https://buymeacoffee.com/albertahkhyan"
              target="_blank"
              rel="noopener noreferrer"
              className="icon-btn hidden sm:inline-flex"
              title="Support this project"
              aria-label="Support this project"
            >
              <Heart className="w-4 h-4" />
            </a>
            <a
              href="https://github.com/albertshkhyan/codegapper-playground"
              target="_blank"
              rel="noopener noreferrer"
              className="icon-btn"
              title="Source code and issues on GitHub"
              aria-label="GitHub repository"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
            </a>

            {/* More menu (mobile) */}
            <div className="relative sm:hidden" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen((v) => !v)}
                className="icon-btn"
                title="More actions"
                aria-label="More actions"
                aria-expanded={isMoreMenuOpen}
              >
                <MoreVertical className="w-5 h-5" />
              </button>
              {isMoreMenuOpen && (
                <div className="absolute right-0 top-full mt-1 py-1 panel bg-raised shadow-[0_8px_24px_-12px_rgb(var(--scrim)/0.35)] z-50 min-w-[190px]">
                  <button type="button" onClick={() => { handleNewSession(); setIsMoreMenuOpen(false); }} className={menuItem}>
                    <Plus className="w-4 h-4 text-graphite" /> New session
                  </button>
                  <button type="button" onClick={() => { handleSaveSession(); setIsMoreMenuOpen(false); }} className={menuItem}>
                    <Save className="w-4 h-4 text-graphite" /> Save
                  </button>
                  <button type="button" onClick={() => { setIsSessionListOpen(true); setIsMoreMenuOpen(false); }} className={menuItem}>
                    <FolderOpen className="w-4 h-4 text-graphite" /> Sessions
                  </button>
                  {canInstall && (
                    <button type="button" onClick={() => { install(); setIsMoreMenuOpen(false); }} className={menuItem}>
                      <Download className="w-4 h-4 text-graphite" /> Install app
                    </button>
                  )}
                  <a
                    href="https://buymeacoffee.com/albertahkhyan"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsMoreMenuOpen(false)}
                    className={menuItem}
                  >
                    <Heart className="w-4 h-4 text-graphite" /> Support this project
                  </a>
                  {onOpenHelp && (
                    <button type="button" onClick={() => { onOpenHelp(); setIsMoreMenuOpen(false); }} className={menuItem}>
                      <HelpCircle className="w-4 h-4 text-graphite" /> Help and shortcuts
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <SessionModal
        isOpen={isNewSessionModalOpen}
        onClose={() => setIsNewSessionModalOpen(false)}
        mode="create"
        onSuccess={handleCreateSession}
      />
      {isSessionListOpen && (
        <Suspense fallback={null}>
          <SessionList
            isOpen={isSessionListOpen}
            onClose={() => setIsSessionListOpen(false)}
            onLoadSession={handleLoadSession}
            onShowToast={onShowToast}
            onSaveCurrent={() => {
              setIsSessionListOpen(false);
              handleSaveSession();
            }}
          />
        </Suspense>
      )}
    </>
  );
};
