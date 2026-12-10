import { describe, expect, it } from 'vitest';
import { extractCardId, mostPopular, validateEventConfig } from '../../src/services/analyticsService';

describe('extractCardId', () => {
  it.each([
    ['AbCdEfGh12', 'AbCdEfGh12'],
    ['https://toys.example.com/card/AbCdEfGh12', 'AbCdEfGh12'],
    ['  https://toys.example.com/card/Ab_d-fGh12/  ', 'Ab_d-fGh12'],
  ])('reads %s', (input, id) => expect(extractCardId(input)).toBe(id));
  it.each(['', 'short', 'https://x.com/card/', 'AbCdEfGh12345'])('rejects %j', (input) => expect(extractCardId(input)).toBeNull());
});

describe('mostPopular', () => {
  const zero = { 'tin-soldier': 0, 'paper-rocket': 0, kite: 0, teddy: 0, 'chess-knight': 0, 'rubber-duck': 0, kaleidoscope: 0, 'spinning-top': 0 };
  it('returns null when there are no cards', () => expect(mostPopular(zero)).toBeNull());
  it('picks the highest count', () => expect(mostPopular({ ...zero, teddy: 3, kite: 1 })).toBe('teddy'));
  it('breaks ties by roster order', () => expect(mostPopular({ ...zero, teddy: 2, kite: 2 })).toBe('kite'));
});

describe('validateEventConfig', () => {
  it('accepts a sensible config', () => expect(() => validateEventConfig({ eventName: 'Fest', eventYear: 2027, galleryEnabled: true })).not.toThrow());
  it.each([
    [{ eventName: '  ', eventYear: 2027 }, /name/],
    [{ eventName: 'x'.repeat(61), eventYear: 2027 }, /name/],
    [{ eventName: 'Fest', eventYear: 2019 }, /year/],
    [{ eventName: 'Fest', eventYear: 2027.5 }, /year/],
  ])('rejects %j', (cfg, re) => expect(() => validateEventConfig({ ...cfg, galleryEnabled: false })).toThrow(re));
});
