import { describe, it, expect } from 'vitest';
import { generateGaps } from './index';
import { parseCodeToAST } from './parse';
import type { GapSettings } from './settings';
import { defaultGapSettings, applyDifficultyPreset } from './settings';
import type { Segment } from './types';
import { seeded } from './testUtils';

/** Rebuild the original source from segments by filling every gap with its answer. */
function reconstruct(segments: Segment[]): string {
  return segments.map((s) => (s.kind === 'text' ? s.value : s.answer)).join('');
}

const SAMPLES: Record<string, string> = {
  basic: `function greet(name) {\n  const msg = 'Hello, ' + name;\n  console.log(msg);\n  return msg.length > 0;\n}`,
  comments: `const ok = a /* > */ > b && c; // && trailing\nif (ok) { run(); }`,
  computed: `const v = obj[key] + obj.prop; arr.push(v);`,
  asyncCode: `async function load(url) {\n  const res = await fetch(url);\n  return res.json();\n}`,
  objectsArrays: `const cfg = { mode: 'dark', size: 12, items: [1, 'two', undefined, flag] };`,
  topLevelReturn: `const x = compute();\nif (!x) return null;\nreturn x.value;`,
};

const ALL_ON: GapSettings = {
  ...defaultGapSettings,
  nodeTypes: {
    properties: true,
    functions: true,
    operators: true,
    literals: { strings: true, numbers: true, booleans: true, nullUndefined: true },
    variables: true,
    keywords: true,
    objectKeys: true,
    arrayElements: true,
  },
};

const SETTINGS: Record<string, GapSettings> = {
  default: defaultGapSettings,
  easy: applyDifficultyPreset('easy', defaultGapSettings),
  medium: applyDifficultyPreset('medium', defaultGapSettings),
  hard: applyDifficultyPreset('hard', defaultGapSettings),
  allOn: ALL_ON,
};

describe('generateGaps invariants', () => {
  for (const [sampleName, code] of Object.entries(SAMPLES)) {
    for (const [settingsName, settings] of Object.entries(SETTINGS)) {
      for (const seed of [1, 7, 99]) {
        it(`${sampleName} / ${settingsName} / seed ${seed}`, () => {
          const { segments, answerKey } = generateGaps(code, settings, { random: seeded(seed) });

          // filling every gap with its answer must reproduce the input exactly
          expect(reconstruct(segments)).toBe(code);

          const gaps = segments.filter((s): s is Extract<Segment, { kind: 'gap' }> => s.kind === 'gap');
          // ids are 1..n in order and match the answer key
          expect(gaps.map((g) => g.id)).toEqual(gaps.map((_, i) => i + 1));
          expect(Object.keys(answerKey).map(Number)).toEqual(gaps.map((g) => g.id));
          for (const g of gaps) {
            expect(answerKey[g.id]).toBe(g.answer);
            expect(g.answer.length).toBeGreaterThan(0);
          }
        });
      }
    }
  }
});

describe('generateGaps', () => {
  it('returns the whole code as text when no node types are enabled', () => {
    const settings: GapSettings = {
      ...defaultGapSettings,
      nodeTypes: { ...ALL_ON.nodeTypes, properties: false, functions: false, operators: false, variables: false, keywords: false, objectKeys: false, arrayElements: false, literals: { strings: false, numbers: false, booleans: false, nullUndefined: false } },
    };
    const { segments, answerKey } = generateGaps('a.b();', settings);
    expect(segments).toEqual([{ kind: 'text', value: 'a.b();' }]);
    expect(answerKey).toEqual({});
  });

  it('generates gaps when only objectKeys is enabled', () => {
    const settings: GapSettings = {
      ...defaultGapSettings,
      countMode: 'fixed',
      fixedCount: 10,
      nodeTypes: { ...ALL_ON.nodeTypes, properties: false, functions: false, operators: false, variables: false, keywords: false, arrayElements: false, literals: { strings: false, numbers: false, booleans: false, nullUndefined: false } },
    };
    const { answerKey } = generateGaps('const o = { alpha: 1, beta: 2 };', settings);
    expect(Object.values(answerKey)).toEqual(['alpha', 'beta']);
  });

  it('is deterministic for the same seed', () => {
    const a = generateGaps(SAMPLES.basic, ALL_ON, { random: seeded(5) });
    const b = generateGaps(SAMPLES.basic, ALL_ON, { random: seeded(5) });
    expect(a).toEqual(b);
  });

  it('throws a descriptive error on invalid syntax', () => {
    expect(() => generateGaps('const = ;', defaultGapSettings)).toThrow(/Failed to parse code/);
  });
});

describe('parseCodeToAST', () => {
  it('maps positions back to the original code for top-level return', () => {
    const code = SAMPLES.topLevelReturn;
    const { answerKey, segments } = generateGaps(code, ALL_ON, { random: seeded(3) });
    expect(reconstruct(segments)).toBe(code);
    expect(Object.keys(answerKey).length).toBeGreaterThan(0);
    expect(() => parseCodeToAST(code)).not.toThrow();
  });
});
