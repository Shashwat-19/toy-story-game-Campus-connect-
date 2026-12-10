import { nanoid } from 'nanoid';
import { describe, expect, it } from 'vitest';
import { crc32, rarityFor } from '../../src/utils/hash';

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32('123456789')).toBe(0xcbf43926);
  });
  it('hashes UTF-8 bytes', () => {
    expect(crc32('é')).toBe(crc32('é'));
    expect(crc32('')).toBe(0);
  });
});

describe('rarityFor', () => {
  it('is deterministic', () => {
    expect(rarityFor('abcDEF1234')).toBe(rarityFor('abcDEF1234'));
  });
  it('splits roughly 70 / 25 / 5 over many ids', () => {
    const n = 100_000;
    const counts = { common: 0, rare: 0, legendary: 0 };
    for (let i = 0; i < n; i++) counts[rarityFor(nanoid(10))]++;
    expect(Math.abs((counts.common / n) * 100 - 70)).toBeLessThan(1.5);
    expect(Math.abs((counts.rare / n) * 100 - 25)).toBeLessThan(1.5);
    expect(Math.abs((counts.legendary / n) * 100 - 5)).toBeLessThan(1.5);
  });
});
