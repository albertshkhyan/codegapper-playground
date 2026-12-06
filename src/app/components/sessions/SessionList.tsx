import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, BookOpen, ChevronRight, Download, GripVertical, HelpCircle, Pencil, Search, Upload } from 'lucide-react';
import { useSessionStore } from '../../../store/useSessionStore';
import { useGapStore } from '../../../store/useGapStore';
import { sessionStorage, type SessionData, type SessionStatus } from '../../../utils/sessionStorage';
import {
  parseSessionImportWithValidation,
  IMPORT_SCHEMA_VERSION,
  type ImportValidationResult,
} from '../../../utils/sessionImport';
import { Dialog } from '../ui/Dialog';
import { Select } from '../ui/Select';
import { SessionModal } from '../SessionModal';
import { GroupEditModal } from '../GroupEditModal';
import { SessionRow } from './SessionRow';
import { ImportFormatDialog, ImportPreviewDialog } from './ImportDialogs';
import { useSessionDragDrop } from './useSessionDragDrop';
import { COLLECTIONS, type CollectionInfo } from '../../../collections';
import { planCollectionImport } from '../../../collections/planCollectionImport';
import {
  UNGROUPED,
  filterAndSort,
  groupSessions,
  isViewEmpty,
  type SortBy,
  type SortDir,
  type StatusFilter,
} from './sessionView';

interface SessionListProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadSession: (session: SessionData) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
  /** Saves the current worksheet as a session (used by the empty state) */
  onSaveCurrent?: () => void;
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

const SORT_OPTIONS: { value: SortBy; label: string; hint?: string }[] = [
  { value: 'custom', label: 'Custom order', hint: 'Drag sessions to arrange them' },
  { value: 'updatedAt', label: 'Last edited' },
  { value: 'createdAt', label: 'Date created' },
  { value: 'name', label: 'Name' },
  { value: 'status', label: 'Status' },
];

export const SessionList: React.FC<SessionListProps> = ({ isOpen, onClose, onLoadSession, onShowToast, onSaveCurrent }) => {
  const sessions = useSessionStore((s) => s.sessions);
  const currentSessionId = useSessionStore((s) => s.currentSessionId);
  const deleteSession = useSessionStore((s) => s.deleteSession);
  const loadSessions = useSessionStore((s) => s.loadSessions);
  const setCurrentSessionId = useSessionStore((s) => s.setCurrentSessionId);
  const setStatus = useGapStore((s) => s.setStatus);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortBy>('custom');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [notesOpen, setNotesOpen] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renamingGroup, setRenamingGroup] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<ImportValidationResult | null>(null);
  const [showFormat, setShowFormat] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [addingCollection, setAddingCollection] = useState<string | null>(null);

  const baseView = useMemo(() => groupSessions(sessions, sessionStorage.getGroupOrder()), [sessions]);
  const view = useMemo(
    () => filterAndSort(baseView, { query, status: statusFilter, sortBy, sortDir }),
    [baseView, query, statusFilter, sortBy, sortDir]
  );
  const isFiltering = query.trim() !== '' || statusFilter !== 'all';
  const canReorder = sortBy === 'custom' && !isFiltering;

  const saveAll = useCallback(
    (updates: SessionData[]) => {
      updates.forEach((s) => sessionStorage.save(s));
      loadSessions();
    },
    [loadSessions]
  );

  const drag = useSessionDragDrop({
    view: baseView,
    enabled: canReorder,
    onCommitSessions: saveAll,
    onCommitGroupOrder: useCallback(
      (order: string[]) => {
        sessionStorage.saveGroupOrder(order);
        loadSessions();
      },
      [loadSessions]
    ),
  });

  const updateSession = (id: string, patch: Partial<SessionData>) => {
    const session = sessions.find((s) => s.id === id);
    if (!session) return;
    saveAll([{ ...session, ...patch, updatedAt: new Date().toISOString() }]);
  };

  const handleSetStatus = (id: string, status: SessionStatus) => {
    updateSession(id, { status });
    if (id === currentSessionId) setStatus(status);
  };

  const handleDelete = (session: SessionData) => {
    deleteSession(session.id);
    onShowToast?.(`Deleted "${session.name}"`, 'info');
  };

  const handleOpen = (session: SessionData) => {
    onLoadSession(session);
    onClose();
  };

  const toggleGroup = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setImportPreview(parseSessionImportWithValidation(text, sessions.map((s) => s.name)));
    };
    reader.onerror = () => onShowToast?.('Could not read that file.', 'error');
    reader.readAsText(file, 'utf-8');
  };

  const confirmImport = () => {
    if (!importPreview || importPreview.validSessions.length === 0) return;
    const groups = new Set<string>();
    importPreview.validSessions.forEach(({ session }) => {
      sessionStorage.save(session);
      if (session.groupName) groups.add(session.groupName);
    });
    groups.forEach((g) => sessionStorage.saveGroup(g));
    loadSessions();
    setCurrentSessionId(importPreview.validSessions[importPreview.validSessions.length - 1].session.id);
    const n = importPreview.validSessions.length;
    onShowToast?.(n === 1 ? `Imported "${importPreview.validSessions[0].displayName}"` : `Imported ${n} sessions`, 'success');
    setImportPreview(null);
  };

  const addCollection = async (collection: CollectionInfo) => {
    setAddingCollection(collection.id);
    try {
      const raw = await collection.load();
      const plan = planCollectionImport(raw, sessionStorage.getAll(), collection.groupName);
      if (plan.toAdd.length === 0) {
        onShowToast?.(
          plan.skipped.length > 0
            ? `${collection.title} is already in your sessions.`
            : `Could not read ${collection.title}: ${plan.invalid[0]?.reason ?? 'no problems found'}`,
          plan.skipped.length > 0 ? 'info' : 'error'
        );
        return;
      }
      plan.toAdd.forEach((s) => sessionStorage.save(s));
      plan.groups.forEach((g) => sessionStorage.saveGroup(g));
      const order = sessionStorage.getGroupOrder();
      const missing = plan.groups.filter((g) => !order.includes(g));
      if (order.length > 0 && missing.length > 0) sessionStorage.saveGroupOrder([...order, ...missing]);
      loadSessions();
      setCollapsed((prev) => {
        const next = new Set(prev);
        plan.groups.forEach((g) => next.delete(g));
        return next;
      });
      const n = plan.toAdd.length;
      const extra = plan.skipped.length > 0 ? ` (${plan.skipped.length} already there)` : '';
      onShowToast?.(`Added ${n === 1 ? '1 problem' : `${n} problems`} from ${collection.title}${extra}`, 'success');
    } catch (error) {
      console.error('Failed to load collection', error);
      onShowToast?.(`Could not load ${collection.title}. Try again.`, 'error');
    } finally {
      setAddingCollection(null);
    }
  };

  const handleExport = () => {
    const json = JSON.stringify({ version: IMPORT_SCHEMA_VERSION, exportedAt: new Date().toISOString(), sessions }, null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `codegapper-sessions-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast?.(sessions.length === 1 ? 'Exported 1 session' : `Exported ${sessions.length} sessions`, 'success');
  };

  if (!isOpen) return null;

  const renderRows = (key: string, list: SessionData[]) => (
    <ul className="space-y-0.5">
      {list.map((session, index) => (
        <SessionRow
          key={session.id}
          session={session}
          isCurrent={session.id === currentSessionId}
          notesOpen={notesOpen === session.id}
          draggable={canReorder}
          isDragging={drag.draggedSession === session.id}
          isDropTarget={
            drag.draggedSession !== null &&
            drag.draggedSession !== session.id &&
            drag.sessionTarget?.key === key &&
            drag.sessionTarget.index === index
          }
          rowProps={drag.sessionRowProps(key, index, session.id) as React.HTMLAttributes<HTMLDivElement>}
          handleProps={drag.sessionHandleProps(session.id)}
          onOpen={() => handleOpen(session)}
          onToggleNotes={() => setNotesOpen((id) => (id === session.id ? null : session.id))}
          onSaveNotes={(notes) => updateSession(session.id, { notes: notes.trim() || undefined })}
          onRename={() => setRenamingId(session.id)}
          onSetStatus={(status) => handleSetStatus(session.id, status)}
          onDelete={() => handleDelete(session)}
        />
      ))}
    </ul>
  );

  const renderSection = (key: string, title: string, list: SessionData[]) => {
    const isGroup = key !== UNGROUPED;
    const expanded = isFiltering || !collapsed.has(key);
    const groupDrag = isGroup ? drag.groupProps(key) : {};
    return (
      <section
        key={key}
        {...(groupDrag as React.HTMLAttributes<HTMLElement>)}
        className={`rounded-md ${drag.draggedGroup === key ? 'opacity-40' : ''} ${
          drag.groupTarget === key ? 'outline outline-2 outline-ink outline-offset-2' : ''
        }`}
      >
        <div className="group flex items-center gap-1 pr-1">
          {isGroup && canReorder ? (
            <span
              {...drag.groupHandleProps(key)}
              className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center text-faint opacity-60 group-hover:opacity-100 touch-none"
              aria-hidden="true"
            >
              <GripVertical className="w-4 h-4" />
            </span>
          ) : (
            <span className="w-2 shrink-0" />
          )}
          <button
            type="button"
            onClick={() => toggleGroup(key)}
            className="flex min-w-0 flex-1 items-center gap-1.5 rounded-[5px] py-1.5 text-left"
            aria-expanded={expanded}
            disabled={isFiltering}
          >
            <ChevronRight className={`w-4 h-4 shrink-0 text-graphite transition-transform ${expanded ? 'rotate-90' : ''}`} />
            <h3 className={`truncate text-sm font-semibold ${isGroup ? 'text-ink' : 'text-graphite'}`}>{title}</h3>
            <span className="text-[13px] text-faint tabular-nums">{list.length}</span>
          </button>
          {isGroup && (
            <button
              type="button"
              onClick={() => setRenamingGroup(key)}
              className="icon-btn opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
              aria-label={`Rename group ${key}`}
              title="Rename group"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {expanded && <div className="mt-0.5">{renderRows(key, list)}</div>}
      </section>
    );
  };

  const hasSessions = sessions.length > 0;

  return (
    <>
      <Dialog
        title={
          <span className="flex items-baseline gap-2">
            Sessions
            {hasSessions && <span className="text-sm font-normal text-graphite tabular-nums">{sessions.length}</span>}
          </span>
        }
        onClose={onClose}
        size="lg"
        toolbar={
          hasSessions && (
            <div className="space-y-2.5">
              <label className="relative block">
                <span className="sr-only">Search sessions</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-faint" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search names, notes and groups"
                  className="field w-full pl-9 min-h-[44px] md:min-h-[36px]"
                />
              </label>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Select label="Show" inlineLabel value={statusFilter} options={STATUS_OPTIONS} onChange={setStatusFilter} />
                <div className="flex items-center gap-1">
                  <Select
                    label="Sort"
                    inlineLabel
                    value={sortBy}
                    options={SORT_OPTIONS}
                    onChange={(next) => {
                      setSortBy(next);
                      // Dates read newest first; names and statuses read A to Z / To do first
                      setSortDir(next === 'name' || next === 'status' ? 'asc' : 'desc');
                    }}
                  />
                  {sortBy !== 'custom' && (
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                      aria-label={sortDir === 'asc' ? 'Ascending, switch to descending' : 'Descending, switch to ascending'}
                      title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
                    >
                      {sortDir === 'asc' ? <ArrowUpNarrowWide className="w-4 h-4" /> : <ArrowDownWideNarrow className="w-4 h-4" />}
                    </button>
                  )}
                </div>
                {sortBy === 'custom' && isFiltering && (
                  <span className="text-[12.5px] text-graphite">Clear the search and filter to rearrange.</span>
                )}
              </div>
            </div>
          )
        }
        footer={
          <>
            <div className="flex items-center gap-1">
              <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportFile} />
              <button type="button" className="btn-quiet" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-4 h-4" /> Import
              </button>
              {hasSessions && (
                <button type="button" className="btn-quiet" onClick={handleExport}>
                  <Download className="w-4 h-4" /> Export
                </button>
              )}
              <button type="button" className="icon-btn" onClick={() => setShowFormat(true)} aria-label="Import file format" title="Import file format">
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>
            {COLLECTIONS.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {COLLECTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="btn-secondary"
                    onClick={() => addCollection(c)}
                    disabled={addingCollection !== null}
                    title={`Add the ${c.title} problems as sessions in the “${c.groupName}” group`}
                  >
                    <BookOpen className="w-4 h-4" />
                    {addingCollection === c.id ? 'Adding…' : `Add ${c.title}`}
                  </button>
                ))}
              </div>
            )}
          </>
        }
      >
        <div className="px-3 py-3 md:px-4">
          {!hasSessions ? (
            <div className="px-3 py-10 max-w-sm">
              <p className="text-[17px] text-ink">No saved sessions yet.</p>
              <p className="mt-1.5 text-sm text-graphite leading-relaxed">
                Save your worksheet to keep your answers and come back to it later. You can also import sessions from a file.
              </p>
              {onSaveCurrent && (
                <button
                  type="button"
                  className="btn-primary mt-5"
                  onClick={() => {
                    onSaveCurrent();
                  }}
                >
                  Save current worksheet
                </button>
              )}
              {COLLECTIONS.length > 0 && (
                <p className="mt-6 text-sm text-graphite leading-relaxed">
                  Or start from a collection:{' '}
                  {COLLECTIONS.map((c, i) => (
                    <React.Fragment key={c.id}>
                      {i > 0 && ', '}
                      <button
                        type="button"
                        className="text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink disabled:opacity-50"
                        onClick={() => addCollection(c)}
                        disabled={addingCollection !== null}
                      >
                        {addingCollection === c.id ? 'adding…' : c.title}
                      </button>
                    </React.Fragment>
                  ))}
                  .
                </p>
              )}
            </div>
          ) : isViewEmpty(view) ? (
            <div className="px-3 py-10">
              <p className="text-[15px] text-ink">
                {query.trim() ? `Nothing matches “${query.trim()}”.` : 'No sessions match this filter.'}
              </p>
              <button
                type="button"
                className="btn-secondary mt-4"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                }}
              >
                Clear search and filter
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {view.orderedGroups.map((name) => renderSection(name, name, view.groups[name]))}
              {view.ungrouped.length > 0 && renderSection(UNGROUPED, view.orderedGroups.length > 0 ? 'Ungrouped' : 'All sessions', view.ungrouped)}
            </div>
          )}
        </div>
      </Dialog>

      {importPreview && (
        <ImportPreviewDialog result={importPreview} onCancel={() => setImportPreview(null)} onConfirm={confirmImport} />
      )}
      {showFormat && <ImportFormatDialog onClose={() => setShowFormat(false)} />}

      <SessionModal
        isOpen={renamingId !== null}
        onClose={() => setRenamingId(null)}
        mode="rename"
        layer={2}
        sessionId={renamingId ?? undefined}
        onSuccess={() => setRenamingId(null)}
      />
      {renamingGroup && (
        <GroupEditModal
          isOpen
          onClose={() => setRenamingGroup(null)}
          groupName={renamingGroup}
          onSuccess={() => {
            loadSessions();
            setRenamingGroup(null);
          }}
        />
      )}
    </>
  );
};
