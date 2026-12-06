import type { SessionData } from '../utils/sessionStorage';
import {
  deepMergeGapSettings,
  normalizeSessionImport,
  validateSessionImportItem,
  type SessionImportItem,
} from '../utils/sessionImport';
import type { GapSettings } from '../shared/lib/gapEngine/settings';

/**
 * One problem in a bundled collection. Either a full session export (with
 * `segments` and `answerKey`) or just code: then gaps are generated the first
 * time the session is opened.
 */
export interface CollectionItem {
  name?: string;
  title?: string;
  inputCode?: string;
  code?: string;
  solution?: string;
  notes?: string;
  description?: string;
  url?: string;
  link?: string;
  difficulty?: string;
  groupName?: string;
  [key: string]: unknown;
}

export interface CollectionPlan {
  /** New sessions, ready to save */
  toAdd: SessionData[];
  /** Names already in the collection's group, left untouched */
  skipped: string[];
  /** Items that could not be read, with the reason */
  invalid: { index: number; reason: string }[];
  /** Every group the new sessions go into */
  groups: string[];
}

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

function itemsOf(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    for (const key of ['sessions', 'problems', 'items', 'questions']) {
      if (Array.isArray(o[key])) return o[key] as unknown[];
    }
  }
  return [];
}

function notesFor(item: CollectionItem): string | undefined {
  const parts = [str(item.notes) ?? str(item.description)];
  const meta = [str(item.difficulty), str(item.url) ?? str(item.link)].filter(Boolean);
  if (meta.length) parts.push(meta.join(' · '));
  const text = parts.filter(Boolean).join('\n\n');
  return text || undefined;
}

let idCounter = 0;
const newId = () => `session_${Date.now()}_${(idCounter++).toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * Works out which sessions a collection adds. Re-running it after a partial
 * import adds only what is missing, so the button is safe to press twice.
 */
export function planCollectionImport(
  raw: unknown,
  existing: SessionData[],
  defaultGroup: string,
  now: Date = new Date()
): CollectionPlan {
  const items = itemsOf(raw);
  // A collection may set gap settings for all its problems; an item's own settings win
  const sharedSettings =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? ((raw as Record<string, unknown>).gapSettings as Partial<GapSettings> | undefined)
      : undefined;
  const plan: CollectionPlan = { toAdd: [], skipped: [], invalid: [], groups: [] };
  if (items.length === 0) {
    plan.invalid.push({ index: -1, reason: 'The collection has no problems in it.' });
    return plan;
  }

  const taken = new Set(existing.map((s) => `${s.groupName ?? ''}\u0000${s.name}`));
  const nextOrder = new Map<string, number>();
  const orderFor = (group: string) => {
    if (!nextOrder.has(group)) {
      const inGroup = existing.filter((s) => s.groupName === group);
      const afterLast = inGroup.reduce((max, s) => Math.max(max, (s.order ?? -1) + 1), 0);
      nextOrder.set(group, Math.max(afterLast, inGroup.length));
    }
    const order = nextOrder.get(group)!;
    nextOrder.set(group, order + 1);
    return order;
  };
  const iso = now.toISOString();

  items.forEach((rawItem, index) => {
    if (!rawItem || typeof rawItem !== 'object') {
      plan.invalid.push({ index, reason: 'Not an object' });
      return;
    }
    const item = rawItem as CollectionItem;
    const name = str(item.name) ?? str(item.title);
    const code = str(item.inputCode) ?? str(item.code) ?? str(item.solution);
    if (!name || !code) {
      plan.invalid.push({ index, reason: 'Needs a name (or title) and code (inputCode, code or solution)' });
      return;
    }
    const group = str(item.groupName) ?? defaultGroup;
    const key = `${group}\u0000${name}`;
    if (taken.has(key)) {
      plan.skipped.push(name);
      return;
    }
    taken.add(key);

    let session: SessionData;
    const hasGaps = Array.isArray(item.segments) && validateSessionImportItem(rawItem, index).length === 0;
    if (hasGaps) {
      session = { ...normalizeSessionImport(item as unknown as SessionImportItem), name, groupName: group };
    } else {
      session = {
        id: newId(),
        name,
        groupName: group,
        inputCode: code,
        // Gaps are generated when the session is first opened
        segments: [],
        answerKey: {},
        userAnswers: {},
        gapSettings: deepMergeGapSettings((item.gapSettings as Partial<GapSettings> | undefined) ?? sharedSettings),
        createdAt: iso,
        updatedAt: iso,
      };
    }
    session.notes = session.notes ?? notesFor(item);
    session.order = orderFor(group);
    session.status = session.status ?? 'todo';
    if (!plan.groups.includes(group)) plan.groups.push(group);
    plan.toAdd.push(session);
  });

  return plan;
}
