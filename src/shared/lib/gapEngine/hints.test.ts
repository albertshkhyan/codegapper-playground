import { describe, it, expect } from 'vitest';
import { hintText } from './hints';

describe('hintText', () => {
  it.each([
    ['filter', 1, 'f…'],
    ['filter', 2, 'f_____'],
    ['filter', 3, 'filter'],
    ["'admin'", 1, "'a…"],
    ["'admin'", 2, "'a____'"],
    ['role.name', 2, 'r___.____'],
    ['x', 1, 'x'],
    ['x', 2, 'x'],
    ['===', 1, '=…'],
    ['===', 2, '=__'],
    ['  map ', 1, 'm…'],
  ] as const)('%s at level %i → %s', (answer, level, expected) => {
    expect(hintText(answer, level)).toBe(expected);
  });
});
