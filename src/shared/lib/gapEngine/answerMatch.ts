import { tokenizer, type Token } from 'acorn';

export type AnswerMatch = 'exact' | 'equivalent' | 'close' | 'wrong';

/**
 * Comparable form of one token. Strings compare by value, so quote style does not
 * matter ('a' == "a"); everything else compares by its source text.
 */
function tokenKey(token: Token, source: string): string {
  const label = token.type.label;
  // acorn sets `value` on tokens but does not declare it in its types
  if (label === 'string') return `string:${String((token as Token & { value?: unknown }).value)}`;
  return `${label}:${source.slice(token.start, token.end)}`;
}

/** Token keys of a code fragment, or null if it does not tokenize (e.g. unclosed string). */
export function tokenKeys(fragment: string): string[] | null {
  try {
    const keys: string[] = [];
    for (const token of tokenizer(fragment, { ecmaVersion: 'latest', allowHashBang: false })) {
      keys.push(tokenKey(token, fragment));
    }
    // A trailing semicolon never changes what the gap means
    while (keys.length > 0 && keys[keys.length - 1] === ';:;') keys.pop();
    return keys;
  } catch {
    return null;
  }
}

function sameKeys(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((k, i) => k === b[i]);
}

/**
 * Edit distance where a swap of two neighbouring letters counts as one edit
 * (optimal string alignment), stopping early once it exceeds `max`.
 */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], prevPrev[j - 2] + 1);
      }
      rowMin = Math.min(rowMin, row[j]);
    }
    if (rowMin > max) return max + 1;
    prevPrev = prev;
    prev = row;
  }
  return prev[b.length];
}

const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();

/**
 * How a learner's answer compares to the expected text of a gap.
 * - exact: same text after trimming
 * - equivalent: same tokens (whitespace, quote style, trailing `;` ignored)
 * - close: a likely typo in a word (one edit or swap away, or only letter case differs); still counts as wrong
 * - wrong: anything else, including an empty answer
 */
export function matchAnswer(expected: string, given: string): AnswerMatch {
  const want = expected.trim();
  const got = given.trim();
  if (!got) return 'wrong';
  if (got === want) return 'exact';

  const wantKeys = tokenKeys(want);
  const gotKeys = tokenKeys(got);
  if (wantKeys && gotKeys) {
    if (sameKeys(wantKeys, gotKeys)) return 'equivalent';
  } else if (collapse(want) === collapse(got)) {
    return 'equivalent';
  }

  // Only words can have typos: `+` vs `-` or `==` vs `===` are real mistakes.
  // A difference only in spacing (`a b` vs `ab`) changes the code, so it is wrong too.
  const hasWord = /[A-Za-z_$]/.test(want);
  const spacingOnly = want.replace(/\s+/g, '') === got.replace(/\s+/g, '');
  if (hasWord && !spacingOnly) {
    if (want.length >= 3 && want.toLowerCase() === got.toLowerCase()) return 'close';
    if (want.length >= 4 && editDistance(collapse(want), collapse(got), 1) <= 1) return 'close';
  }
  return 'wrong';
}

export const isAccepted = (m: AnswerMatch) => m === 'exact' || m === 'equivalent';
