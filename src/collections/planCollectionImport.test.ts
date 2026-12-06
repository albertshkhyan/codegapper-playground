import { describe, it, expect } from 'vitest';
import { planCollectionImport } from './planCollectionImport';
import type { SessionData } from '../utils/sessionStorage';

const NOW = new Date('2026-12-06T00:00:00Z');
const existingSession = (name: string, groupName?: string, order?: number): SessionData => ({
  id: name, name, groupName, order, inputCode: 'x', segments: [], answerKey: {}, userAnswers: {},
  gapSettings: {} as SessionData['gapSettings'], createdAt: '', updatedAt: '',
});

describe('planCollectionImport', () => {
  it('turns plain code items into sessions in the collection group, gaps left for later', () => {
    const plan = planCollectionImport(
      { problems: [{ title: 'Two Sum', code: 'function f() {}', difficulty: 'Easy', url: 'https://leetcode.com/problems/two-sum/' }] },
      [],
      'LeetCode 75',
      NOW
    );
    expect(plan.invalid).toEqual([]);
    expect(plan.groups).toEqual(['LeetCode 75']);
    const [s] = plan.toAdd;
    expect(s).toMatchObject({ name: 'Two Sum', groupName: 'LeetCode 75', inputCode: 'function f() {}', segments: [], order: 0, status: 'todo' });
    expect(s.notes).toBe('Easy · https://leetcode.com/problems/two-sum/');
  });

  it('keeps pre-generated gaps from an export-format item', () => {
    const plan = planCollectionImport(
      [{ name: 'Add', inputCode: 'add', segments: [{ kind: 'gap', id: 0, answer: 'add' }], answerKey: { 0: 'add' } }],
      [],
      'LeetCode 75'
    );
    expect(plan.toAdd[0].segments).toHaveLength(1);
    expect(plan.toAdd[0].answerKey).toEqual({ 0: 'add' });
  });

  it('skips problems already in the group and appends the rest after them', () => {
    const existing = [existingSession('Two Sum', 'LeetCode 75', 0), existingSession('Two Sum', 'Other')];
    const plan = planCollectionImport(
      [{ name: 'Two Sum', code: 'a' }, { name: 'Merge Strings', code: 'b' }],
      existing,
      'LeetCode 75'
    );
    expect(plan.skipped).toEqual(['Two Sum']);
    expect(plan.toAdd.map((s) => [s.name, s.order])).toEqual([['Merge Strings', 1]]);
  });

  it('respects a groupName on the item and reports unreadable items', () => {
    const plan = planCollectionImport(
      [{ name: 'A', code: 'a', groupName: 'Arrays' }, { name: 'No code' }, 'nope'],
      [],
      'LeetCode 75'
    );
    expect(plan.toAdd[0].groupName).toBe('Arrays');
    expect(plan.invalid.map((i) => i.index)).toEqual([1, 2]);
  });

  it('reports an empty collection', () => {
    expect(planCollectionImport({}, [], 'X').invalid).toHaveLength(1);
  });
});
