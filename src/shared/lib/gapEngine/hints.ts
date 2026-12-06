/** Hint levels: 1 = how it starts, 2 = its shape (length and punctuation), 3 = the whole answer. */
export type HintLevel = 1 | 2 | 3;

const WORD_CHAR = /[\p{L}\p{N}_$]/u;

/**
 * Text shown above a gap for a given hint level.
 * Level 1 reveals everything up to the first letter or digit ("'a…" for 'admin').
 * Level 2 also shows the shape: remaining letters and digits become "_", while
 * punctuation and spaces stay ("role.name" → "r___.____"). For answers with no letters
 * (operators) only the length is shown ("===" → "=__").
 */
export function hintText(answer: string, level: HintLevel): string {
  const text = answer.trim();
  if (level >= 3) return text;

  const chars = [...text];
  const first = chars.findIndex((c) => WORD_CHAR.test(c));
  // No letters at all (operators, brackets): the first character is the only fair hint
  const revealUpTo = first === -1 ? 0 : first;

  if (level === 1) {
    const prefix = chars.slice(0, revealUpTo + 1).join('');
    return chars.length > revealUpTo + 1 ? `${prefix}…` : prefix;
  }
  const isMasked = (c: string) => (first === -1 ? c.trim() !== '' : WORD_CHAR.test(c));
  return chars.map((c, i) => (i <= revealUpTo || !isMasked(c) ? c : '_')).join('');
}
