import { describe, it, expect } from 'vitest';
import {
  collectAllEligibleNodes,
  selectRandomGapNodes,
  findOperatorStart,
  removeOverlappingNodes,
} from './gapStrategy';
import { parseCodeToAST } from './parse';
import type { GapSettings } from './settings';
import { defaultGapSettings } from './settings';
import { seeded } from './testUtils';

const NONE: GapSettings['nodeTypes'] = {
  properties: false,
  functions: false,
  operators: false,
  literals: { strings: false, numbers: false, booleans: false, nullUndefined: false },
  variables: false,
  keywords: false,
  objectKeys: false,
  arrayElements: false,
};

function only(nodeTypes: Partial<GapSettings['nodeTypes']>): GapSettings {
  return {
    ...defaultGapSettings,
    nodeTypes: { ...NONE, ...nodeTypes, literals: { ...NONE.literals, ...nodeTypes.literals } },
  };
}

function answers(code: string, settings: GapSettings): string[] {
  return collectAllEligibleNodes(parseCodeToAST(code), code, settings).map((n) => n.answer);
}

/** Every eligible node's range must slice exactly its answer out of the source. */
function expectRangesMatchSource(code: string, settings: GapSettings) {
  const nodes = collectAllEligibleNodes(parseCodeToAST(code), code, settings);
  for (const n of nodes) {
    expect(code.slice(n.start, n.end)).toBe(n.answer);
  }
  return nodes;
}

describe('findOperatorStart', () => {
  it('finds an operator surrounded by whitespace', () => {
    const code = 'a + b';
    expect(findOperatorStart(code, 1, 4, '+')).toBe(2);
  });

  it('skips closing/opening parentheses', () => {
    const code = '(a) * (b)';
    expect(findOperatorStart(code, 2, 7, '*')).toBe(4);
  });

  it('ignores operator-like characters inside block comments', () => {
    const code = 'a /* > */ > b';
    expect(findOperatorStart(code, 1, 12, '>')).toBe(10);
  });

  it('ignores operator-like characters inside line comments', () => {
    const code = 'a // && nope\n&& b';
    expect(findOperatorStart(code, 1, 16, '&&')).toBe(13);
  });

  it('returns -1 when the operator is not present', () => {
    expect(findOperatorStart('a  b', 1, 3, '+')).toBe(-1);
  });
});

describe('removeOverlappingNodes', () => {
  it('collapses identical ranges and sorts by start', () => {
    const result = removeOverlappingNodes([
      { start: 10, end: 12, answer: 'b' },
      { start: 0, end: 3, answer: 'a' },
      { start: 10, end: 12, answer: 'b' },
    ]);
    expect(result).toEqual([
      { start: 0, end: 3, answer: 'a' },
      { start: 10, end: 12, answer: 'b' },
    ]);
  });

  it('drops nodes that overlap an earlier node', () => {
    const result = removeOverlappingNodes([
      { start: 0, end: 5, answer: 'aaaaa' },
      { start: 3, end: 7, answer: 'bbbb' },
      { start: 5, end: 6, answer: 'c' },
    ]);
    expect(result.map((n) => n.answer)).toEqual(['aaaaa', 'c']);
  });
});

describe('collectAllEligibleNodes', () => {
  it('collects non-computed member properties only', () => {
    const code = 'obj.foo; obj[key]; obj["bar"];';
    expect(answers(code, only({ properties: true }))).toEqual(['foo']);
  });

  it('collects identifier callees', () => {
    const code = 'run(); obj.method();';
    expect(answers(code, only({ functions: true }))).toEqual(['run']);
  });

  it('locates operators correctly even with comments and parentheses', () => {
    const code = 'const x = (a) /* > */ > b && c;';
    const nodes = expectRangesMatchSource(code, only({ operators: true }));
    expect(nodes.map((n) => n.answer)).toEqual(['>', '&&']);
    expect(nodes[0].start).toBe(code.lastIndexOf('>'));
  });

  it('collects literals by kind, including BigInt as a number', () => {
    const code = "const s = 'hi'; const n = 42; const big = 10n; const t = true; const z = null;";
    expect(answers(code, only({ literals: { strings: true, numbers: false, booleans: false, nullUndefined: false } }))).toEqual(["'hi'"]);
    expect(answers(code, only({ literals: { strings: false, numbers: true, booleans: false, nullUndefined: false } }))).toEqual(['42', '10n']);
    expect(answers(code, only({ literals: { strings: false, numbers: false, booleans: true, nullUndefined: false } }))).toEqual(['true']);
    expect(answers(code, only({ literals: { strings: false, numbers: false, booleans: false, nullUndefined: true } }))).toEqual(['null']);
  });

  it('treats `undefined` as a null/undefined literal', () => {
    const code = 'let a = undefined; if (b === undefined) {}';
    const nodes = expectRangesMatchSource(
      code,
      only({ literals: { strings: false, numbers: false, booleans: false, nullUndefined: true } })
    );
    expect(nodes.map((n) => n.answer)).toEqual(['undefined', 'undefined']);
  });

  it('collects declared variable names and function params', () => {
    const code = 'const total = 1; function add(x, y) { return x + y; }';
    expect(answers(code, only({ variables: true }))).toEqual(['total', 'x', 'y']);
  });

  it('collects keywords at the right positions', () => {
    const code = 'async function f() { if (a) { return await g(); } for (;;) { break; } }';
    const nodes = expectRangesMatchSource(code, only({ keywords: true }));
    expect(nodes.map((n) => n.answer)).toEqual(['async', 'if', 'return', 'await', 'for', 'break']);
  });

  it('collects object literal keys but not computed, shorthand or destructuring keys', () => {
    const code = "const o = { foo: 1, 'bar': 2, baz() {}, [dyn]: 3, short }; const { pat } = o;";
    const nodes = expectRangesMatchSource(code, only({ objectKeys: true }));
    expect(nodes.map((n) => n.answer)).toEqual(['foo', "'bar'", 'baz']);
  });

  it('collects simple array elements, skipping holes, spreads and complex values', () => {
    const code = "const arr = [a, 1, 'x', , ...rest, f(), [b]];";
    const nodes = expectRangesMatchSource(code, only({ arrayElements: true }));
    expect(nodes.map((n) => n.answer)).toEqual(['a', '1', "'x'", 'b']);
  });

  it('never returns overlapping ranges when several node types match the same token', () => {
    const code = "const arr = [1, 'x', undefined]; const o = { k: arr.length };";
    const nodes = expectRangesMatchSource(code, {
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
    });
    for (let i = 1; i < nodes.length; i++) {
      expect(nodes[i].start).toBeGreaterThanOrEqual(nodes[i - 1].end);
    }
    // the array literals appear once each, not twice
    expect(nodes.filter((n) => n.answer === '1')).toHaveLength(1);
  });

  it('applies exclusions', () => {
    const code = 'obj.length; obj.custom;';
    const settings = {
      ...only({ properties: true }),
      exclusions: { commonNames: true, builtIns: false, singleLetterVars: false, customList: [] },
    };
    expect(answers(code, settings)).toEqual(['custom']);
  });
});

describe('selectRandomGapNodes', () => {
  const nodes = Array.from({ length: 10 }, (_, i) => ({ start: i * 10, end: i * 10 + 3, answer: `n${i}` }));

  it('returns an empty array for no eligible nodes', () => {
    expect(selectRandomGapNodes([], defaultGapSettings)).toEqual([]);
  });

  it('returns nodes sorted by position with sequential ids starting at 1', () => {
    const result = selectRandomGapNodes(nodes, { ...defaultGapSettings, countMode: 'fixed', fixedCount: 4 }, seeded(1));
    expect(result).toHaveLength(4);
    expect(result.map((n) => n.id)).toEqual([1, 2, 3, 4]);
    for (let i = 1; i < result.length; i++) {
      expect(result[i].start).toBeGreaterThan(result[i - 1].start);
    }
  });

  it('is deterministic for the same seed', () => {
    const settings = { ...defaultGapSettings, countMode: 'fixed' as const, fixedCount: 5 };
    expect(selectRandomGapNodes(nodes, settings, seeded(42))).toEqual(selectRandomGapNodes(nodes, settings, seeded(42)));
  });
});
