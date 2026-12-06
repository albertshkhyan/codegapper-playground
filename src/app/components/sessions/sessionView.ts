import type { SessionData, SessionStatus } from '../../../utils/sessionStorage';

/** Key used for sessions that are not in any group */
export const UNGROUPED = '__uncategorized__';

export type StatusFilter = 'all' | SessionStatus;
/** 'custom' is the order the user arranged by dragging */
export type SortBy = 'custom' | 'updatedAt' | 'createdAt' | 'name' | 'status';
export type SortDir = 'asc' | 'desc';

export interface SessionView {
  groups: Record<string, SessionData[]>;
  ungrouped: SessionData[];
  /** Group names in display order */
  orderedGroups: string[];
}

export interface ViewOptions {
  query: string;
  status: StatusFilter;
  sortBy: SortBy;
  sortDir: SortDir;
}

export const STATUS_LABELS: Record<SessionStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  completed: 'Completed',
};

const STATUS_ORDER: Record<SessionStatus, number> = { todo: 0, in_progress: 1, completed: 2 };

export const statusOf = (s: SessionData): SessionStatus => s.status ?? 'todo';

/** Manual (dragged) order first; sessions never dragged fall back to newest first. */
export function byManualOrder(a: SessionData, b: SessionData): number {
  if (a.order !== undefined && b.order !== undefined) return a.order - b.order;
  if (a.order !== undefined) return -1;
  if (b.order !== undefined) return 1;
  return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
}

/** Group sessions and order groups by the stored group order (new groups go last). */
export function groupSessions(sessions: SessionData[], storedGroupOrder: string[]): SessionView {
  const groups: Record<string, SessionData[]> = {};
  const ungrouped: SessionData[] = [];

  for (const session of sessions) {
    if (session.groupName) (groups[session.groupName] ??= []).push(session);
    else ungrouped.push(session);
  }
  for (const list of Object.values(groups)) list.sort(byManualOrder);
  ungrouped.sort(byManualOrder);

  const names = Object.keys(groups);
  const orderedGroups = [
    ...storedGroupOrder.filter((name) => name in groups),
    ...names.filter((name) => !storedGroupOrder.includes(name)),
  ];

  return { groups, ungrouped, orderedGroups };
}

function compareBy(sortBy: SortBy): (a: SessionData, b: SessionData) => number {
  switch (sortBy) {
    case 'name':
      return (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
    case 'updatedAt':
      return (a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
    case 'createdAt':
      return (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt);
    case 'status':
      return (a, b) => STATUS_ORDER[statusOf(a)] - STATUS_ORDER[statusOf(b)];
    case 'custom':
    default:
      return byManualOrder;
  }
}

export function matchesQuery(session: SessionData, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    session.name.toLowerCase().includes(q) ||
    (session.notes?.toLowerCase().includes(q) ?? false) ||
    (session.groupName?.toLowerCase().includes(q) ?? false)
  );
}

/** Apply search, status filter and sorting. Empty groups are dropped. */
export function filterAndSort(view: SessionView, { query, status, sortBy, sortDir }: ViewOptions): SessionView {
  const base = compareBy(sortBy);
  // Custom order has no direction
  const compare = sortBy === 'custom' || sortDir === 'asc' ? base : (a: SessionData, b: SessionData) => -base(a, b);
  const keep = (s: SessionData) => matchesQuery(s, query) && (status === 'all' || statusOf(s) === status);
  const apply = (list: SessionData[]) => list.filter(keep).sort(compare);

  const groups: Record<string, SessionData[]> = {};
  for (const name of view.orderedGroups) {
    const list = apply(view.groups[name] ?? []);
    if (list.length > 0) groups[name] = list;
  }

  return {
    groups,
    ungrouped: apply(view.ungrouped),
    orderedGroups: view.orderedGroups.filter((name) => name in groups),
  };
}

export function isViewEmpty(view: SessionView): boolean {
  return view.orderedGroups.length === 0 && view.ungrouped.length === 0;
}

export function formatTimeAgo(dateString: string, now: number = Date.now()): string {
  const then = Date.parse(dateString);
  const mins = Math.floor((now - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(then).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Work out the sessions to save when `sessionId` is dropped at `targetIndex`
 * of the group `targetKey` (UNGROUPED for no group). Every session in the
 * affected group(s) gets a fresh, contiguous `order`.
 * Returns null when nothing changes.
 */
export function planSessionMove(
  view: SessionView,
  sessionId: string,
  targetKey: string,
  targetIndex: number
): SessionData[] | null {
  const listFor = (key: string) => (key === UNGROUPED ? view.ungrouped : view.groups[key] ?? []);
  const all = [...view.ungrouped, ...Object.values(view.groups).flat()];
  const dragged = all.find((s) => s.id === sessionId);
  if (!dragged) return null;

  const sourceKey = dragged.groupName ?? UNGROUPED;
  const now = new Date().toISOString();
  const renumber = (list: SessionData[]) => list.map((s, i) => ({ ...s, order: i }));

  if (sourceKey === targetKey) {
    const list = [...listFor(sourceKey)];
    const from = list.findIndex((s) => s.id === sessionId);
    const to = Math.max(0, Math.min(targetIndex, list.length - 1));
    if (from === -1 || from === to) return null;
    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);
    return renumber(list).map((s) => (s.id === sessionId ? { ...s, updatedAt: now } : s));
  }

  const source = listFor(sourceKey).filter((s) => s.id !== sessionId);
  const target = [...listFor(targetKey)];
  const movedSession: SessionData = {
    ...dragged,
    groupName: targetKey === UNGROUPED ? undefined : targetKey,
    updatedAt: now,
  };
  target.splice(Math.max(0, Math.min(targetIndex, target.length)), 0, movedSession);
  return [...renumber(source), ...renumber(target)];
}

/** New group order after dragging `source` onto `target`, or null if unchanged. */
export function planGroupMove(orderedGroups: string[], source: string, target: string): string[] | null {
  const from = orderedGroups.indexOf(source);
  const to = orderedGroups.indexOf(target);
  if (from === -1 || to === -1 || from === to) return null;
  const next = [...orderedGroups];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
