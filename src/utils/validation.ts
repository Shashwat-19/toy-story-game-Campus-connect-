import { isProfane } from './profanity';

export const NAME_MAX = 20;
/** Letters (any script, with combining marks), digits, space, dot, underscore, hyphen. Mirrors firestore.rules. */
export const NAME_REGEX = /^[\p{L}\p{M}\p{N} ._-]{1,20}$/u;

export type NameError = 'empty' | 'too_long' | 'chars' | 'profanity';
export type NameResult = { ok: true; value: string } | { ok: false; reason: NameError };

export const NAME_ERROR_TEXT: Record<NameError, string> = {
  empty: 'Type a name for your card.',
  too_long: `Keep it to ${NAME_MAX} characters.`,
  chars: 'Use letters, numbers, spaces, dots, dashes or underscores.',
  profanity: 'Let’s keep it friendly. Try another name.',
};

export function normaliseName(raw: string): string {
  return raw.normalize('NFC').replace(/\s+/g, ' ').trim();
}

export function validateName(raw: string): NameResult {
  const value = normaliseName(raw);
  if (!value) return { ok: false, reason: 'empty' };
  if ([...value].length > NAME_MAX) return { ok: false, reason: 'too_long' };
  if (!NAME_REGEX.test(value)) return { ok: false, reason: 'chars' };
  if (isProfane(value)) return { ok: false, reason: 'profanity' };
  return { ok: true, value };
}
