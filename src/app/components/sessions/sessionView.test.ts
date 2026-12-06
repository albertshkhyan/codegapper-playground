import { describe, it, expect } from 'vitest';
import type { SessionData } from '../../../utils/sessionStorage';
import { defaultGapSettings } from '../../../shared/lib/gapEngine/settings';
import {
  groupSessions,
  filterAndSort,
  formatTimeAgo,
  isViewEmpty,
  matchesQuery,
  planSessionMove,
  planGroupMove,
  UNGROUPED,
} from './sessionView';

let seq = 0;
function session(overrides: Partial<SessionData>): SessionData {
  seq++;
  return {
    id: `s${seq}`,
    name: `Session ${seq}`,
    createdAt: `2026-01-${String(seq).padStart(2, '0')}T00:00:00.000Z`,
    updatedAt: `2026-02-${String(seq).padStart(2, '0')}T00:00:00.000Z`,
    inputCode: '',
    segments: [],
    answerKey: {},
    userAnswers: {},
    gapSettings: defaultGapSettings,
    ...overrides,
  };
}

const names = (list: SessionData[]) => list.map((s) => s.name);
const ALL = { query: '', status: 'all' as const, sortBy: 'custom' as const, sortDir: 'desc' as const };

describe('groupSessions', () => {
  it('splits grouped and ungrouped sessions', () => {
    const view = groupSessions(
      [session({ name: 'a', groupName: 'Arrays' }), session({ name: 'b' }), session({ name: 'c', groupName: 'Async' })],
      []
    );
    expect(Object.keys(view.groups).sort()).toEqual(['Arrays', 'Async']);
    expect(names(view.ungrouped)).toEqual(['b']);
  });

  it('orders groups by stored order, appending new groups', () => {
    const view = groupSessions(
      [session({ groupName: 'A' }), session({ groupName: 'B' }), session({ groupName: 'C' })],
      ['C', 'Gone', 'A']
    );
    expect(view.orderedGroups).toEqual(['C', 'A', 'B']);
  });

  it('sorts by manual order first, then newest first', () => {
    const view = groupSessions(
      [
        session({ name: 'old', updatedAt: '2026-01-01T00:00:00Z' }),
        session({ name: 'second', order: 1 }),
        session({ name: 'new', updatedAt: '2026-03-01T00:00:00Z' }),
        session({ name: 'first', order: 0 }),
      ],
      []
    );
    expect(names(view.ungrouped)).toEqual(['first', 'second', 'new', 'old']);
  });
});

describe('filterAndSort', () => {
  const view = groupSessions(
    [
      session({ name: 'Map basics', groupName: 'Arrays', status: 'completed', order: 1 }),
      session({ name: 'Filter', groupName: 'Arrays', status: 'todo', order: 0, notes: 'predicate functions' }),
      session({ name: 'Promises', groupName: 'Async', status: 'in_progress' }),
      session({ name: 'Loose', status: 'todo' }),
    ],
    []
  );

  it('keeps custom order and ignores direction', () => {
    const out = filterAndSort(view, { ...ALL, sortDir: 'asc' });
    expect(names(out.groups.Arrays)).toEqual(['Filter', 'Map basics']);
  });

  it('filters by status and drops empty groups', () => {
    const out = filterAndSort(view, { ...ALL, status: 'todo' });
    expect(out.orderedGroups).toEqual(['Arrays']);
    expect(names(out.groups.Arrays)).toEqual(['Filter']);
    expect(names(out.ungrouped)).toEqual(['Loose']);
  });

  it('searches names, notes and group names', () => {
    expect(names(filterAndSort(view, { ...ALL, query: 'predicate' }).groups.Arrays)).toEqual(['Filter']);
    expect(filterAndSort(view, { ...ALL, query: 'async' }).orderedGroups).toEqual(['Async']);
    expect(isViewEmpty(filterAndSort(view, { ...ALL, query: 'nothing matches' }))).toBe(true);
  });

  it('sorts by name in both directions', () => {
    expect(names(filterAndSort(view, { ...ALL, sortBy: 'name', sortDir: 'asc' }).groups.Arrays)).toEqual(['Filter', 'Map basics']);
    expect(names(filterAndSort(view, { ...ALL, sortBy: 'name', sortDir: 'desc' }).groups.Arrays)).toEqual(['Map basics', 'Filter']);
  });

  it('sorts by status', () => {
    expect(names(filterAndSort(view, { ...ALL, sortBy: 'status', sortDir: 'asc' }).groups.Arrays)).toEqual(['Filter', 'Map basics']);
  });
});

describe('matchesQuery', () => {
  it('matches everything for an empty query', () => {
    expect(matchesQuery(session({}), '   ')).toBe(true);
  });
});

describe('formatTimeAgo', () => {
  const now = Date.parse('2026-06-10T12:00:00Z');
  it('formats recent times', () => {
    expect(formatTimeAgo('2026-06-10T11:59:40Z', now)).toBe('just now');
    expect(formatTimeAgo('2026-06-10T11:59:00Z', now)).toBe('1 minute ago');
    expect(formatTimeAgo('2026-06-10T09:00:00Z', now)).toBe('3 hours ago');
    expect(formatTimeAgo('2026-06-08T12:00:00Z', now)).toBe('2 days ago');
  });
  it('falls back to a date after a week', () => {
    expect(formatTimeAgo('2026-05-01T12:00:00Z', now)).not.toMatch(/ago/);
  });
});

describe('planSessionMove', () => {
  const make = () =>
    groupSessions(
      [
        session({ id: 'a', name: 'a', groupName: 'G', order: 0 }),
        session({ id: 'b', name: 'b', groupName: 'G', order: 1 }),
        session({ id: 'c', name: 'c', groupName: 'G', order: 2 }),
        session({ id: 'x', name: 'x', order: 0 }),
      ],
      ['G']
    );

  it('reorders within a group with contiguous order values', () => {
    const updates = planSessionMove(make(), 'a', 'G', 2)!;
    expect(updates.map((s) => [s.id, s.order])).toEqual([
      ['b', 0],
      ['c', 1],
      ['a', 2],
    ]);
  });

  it('returns null when dropped on its own position', () => {
    expect(planSessionMove(make(), 'b', 'G', 1)).toBeNull();
  });

  it('moves a session into another group and renumbers both', () => {
    const updates = planSessionMove(make(), 'b', UNGROUPED, 0)!;
    const byId = Object.fromEntries(updates.map((s) => [s.id, s]));
    expect(byId.b.groupName).toBeUndefined();
    expect(byId.b.order).toBe(0);
    expect(byId.x.order).toBe(1);
    expect([byId.a.order, byId.c.order]).toEqual([0, 1]);
  });

  it('moves an ungrouped session into a group', () => {
    const updates = planSessionMove(make(), 'x', 'G', 1)!;
    const byId = Object.fromEntries(updates.map((s) => [s.id, s]));
    expect(byId.x.groupName).toBe('G');
    expect(['a', 'x', 'b', 'c'].map((id) => byId[id].order)).toEqual([0, 1, 2, 3]);
  });
});

describe('planGroupMove', () => {
  it('moves a group to the target position', () => {
    expect(planGroupMove(['A', 'B', 'C'], 'A', 'C')).toEqual(['B', 'C', 'A']);
    expect(planGroupMove(['A', 'B', 'C'], 'C', 'A')).toEqual(['C', 'A', 'B']);
  });
  it('returns null for no-op or unknown groups', () => {
    expect(planGroupMove(['A', 'B'], 'A', 'A')).toBeNull();
    expect(planGroupMove(['A', 'B'], 'Z', 'A')).toBeNull();
  });
});
