import { describe, it, expect } from 'vitest';
import { editDistance, matchAnswer, tokenKeys } from './answerMatch';

describe('matchAnswer', () => {
  it.each([
    ['map', 'map'],
    ['map', '  map  '],
  ])('exact: %s / %s', (want, got) => expect(matchAnswer(want, got)).toBe('exact'));

  it.each([
    ["'admin'", '"admin"'],
    ['"a b"', "'a b'"],
    ['(role) => role.active', '(role)=>role.active'],
    ['x = 1', 'x=1'],
    ['foo()', 'foo();'],
    ['a  +  b', 'a + b'],
    ['`id-${n}`', '`id-${n}`;'],
  ])('equivalent: %s / %s', (want, got) => expect(matchAnswer(want, got)).toBe('equivalent'));

  it.each([
    ['filter', 'fliter'],
    ['filter', 'filte'],
    ['response', 'Response'],
    ['includes', 'include'],
  ])('close: %s / %s', (want, got) => expect(matchAnswer(want, got)).toBe('close'));

  it.each([
    ['+', '-'],
    ['in', 'of'],
    ['===', '=='],
    ['map', 'mop'], // too short to call a typo
    ['filter', 'reduce'],
    ['"a b"', '"ab"'], // string contents still matter
    ['a b', 'ab'],
    ['1', '1.0'],
    ['map', ''],
  ])('wrong: %s / %s', (want, got) => expect(matchAnswer(want, got)).toBe('wrong'));

  it('falls back to whitespace-collapsed comparison when a side does not tokenize', () => {
    expect(tokenKeys('"unclosed')).toBeNull();
    expect(matchAnswer('"unclosed  x', '"unclosed x')).toBe('equivalent');
  });

  it('is case-sensitive for acceptance', () => {
    expect(matchAnswer('Map', 'map')).toBe('close');
  });
});

describe('editDistance', () => {
  it('computes small distances and caps large ones', () => {
    expect(editDistance('kitten', 'sitten')).toBe(1);
    expect(editDistance('abc', 'abc')).toBe(0);
    expect(editDistance('abc', 'xyz', 1)).toBe(2);
    expect(editDistance('a', 'abcdef', 2)).toBe(3);
  });
});
