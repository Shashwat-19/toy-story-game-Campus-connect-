import { describe, expect, it } from 'vitest';
import { NAME_MAX, normaliseName, validateName } from '../../src/utils/validation';

describe('normaliseName', () => {
  it('trims and collapses inner whitespace', () => {
    expect(normaliseName('  Asha   Rao ')).toBe('Asha Rao');
  });
  it('normalises to NFC', () => {
    expect(normaliseName('René')).toBe('René');
  });
});

describe('validateName', () => {
  it.each(['Asha', 'अनन्या', 'தமிழ்', 'Jean-Luc', 'R2.D2', 'mo_salah', 'W'.repeat(NAME_MAX)])('accepts %s', (n) => {
    expect(validateName(n)).toEqual({ ok: true, value: normaliseName(n) });
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['W'.repeat(NAME_MAX + 1), 'too_long'],
    ['<b>', 'chars'],
    ['hi 🙂', 'chars'],
    ['a/b', 'chars'],
  ])('rejects %j as %s', (n, reason) => {
    expect(validateName(n)).toEqual({ ok: false, reason });
  });

  it('counts length in characters, not UTF-16 units', () => {
    expect(validateName('अ'.repeat(20)).ok).toBe(true);
  });

  it('rejects profanity', () => {
    expect(validateName('sh1t')).toEqual({ ok: false, reason: 'profanity' });
  });
});
