import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../../src/data/characters';
import { CARD_THEMES, THEME_IDS } from '../../src/data/cardThemes';
import { CARD_H, CARD_W, SAFE_AREA, computeLayout, type Box, type CardData, type Measure } from '../../src/services/cardGenerator';

/** Worst case: every character is as wide as the font size (wider than a real "W"). */
const worst: Measure = (text, font) => {
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1]);
  return [...text].length * size;
};

const base = (over: Partial<CardData> = {}): CardData => ({
  cardId: 'AbCdEfGh12',
  displayName: 'Asha',
  characterId: 'kite',
  cardTheme: 'classic',
  rarity: 'common',
  eventName: 'Spring Fest',
  eventYear: 2027,
  ...over,
});

const inside = (b: Box, s: Box) => b.x >= s.x && b.y >= s.y && b.x + b.w <= s.x + s.w && b.y + b.h <= s.y + s.h;
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('computeLayout', () => {
  it('uses a 1080×1350 portrait canvas', () => {
    expect([CARD_W, CARD_H]).toEqual([1080, 1350]);
  });

  const LONG = 'W'.repeat(20);
  const LONG_EVENT = 'International Inter-College Cultural Fest';
  for (const c of CHARACTERS) {
    for (const t of THEME_IDS) {
      for (const rarity of ['common', 'rare', 'legendary'] as const) {
        it(`${c.id} / ${t} / ${rarity}: boxes stay in the safe area and never overlap`, () => {
          const layout = computeLayout(base({ displayName: LONG, characterId: c.id, cardTheme: t, rarity, eventName: LONG_EVENT }), CARD_THEMES[t], worst);
          for (const b of layout.boxes) expect(inside(b, SAFE_AREA), `${b.id} outside safe area`).toBe(true);
          for (let i = 0; i < layout.boxes.length; i++)
            for (let j = i + 1; j < layout.boxes.length; j++) {
              const a = layout.boxes[i]!;
              const b = layout.boxes[j]!;
              expect(overlap(a, b), `${a.id} overlaps ${b.id}`).toBe(false);
            }
        });
      }
    }
  }

  it('fits every text box: measured width ≤ box width', () => {
    const layout = computeLayout(base({ displayName: LONG }), CARD_THEMES.classic, worst);
    for (const b of layout.boxes) if (b.kind === 'text' || b.kind === 'pill' || b.kind === 'badge') {
      expect(worst(b.text, b.font), b.id).toBeLessThanOrEqual(b.w);
    }
  });

  it('shrinks a long name to the minimum size, then ellipsises', () => {
    const layout = computeLayout(base({ displayName: LONG }), CARD_THEMES.classic, worst);
    const name = layout.boxes.find((b) => b.id === 'displayName')!;
    expect(name.kind).toBe('text');
    if (name.kind !== 'text') return;
    expect(name.size).toBe(name.minSize);
    expect(name.text.endsWith('…')).toBe(true);
  });

  it('keeps a short name at full size and unchanged', () => {
    const layout = computeLayout(base({ displayName: 'Asha' }), CARD_THEMES.classic, worst);
    const name = layout.boxes.find((b) => b.id === 'displayName')!;
    if (name.kind !== 'text') throw new Error('expected text');
    expect(name.text).toBe('Asha');
    expect(name.size).toBe(name.maxSize);
  });

  it('never splits a grapheme cluster when ellipsising', () => {
    const original = 'अनन्या अनन्या अनन्या';
    const layout = computeLayout(base({ displayName: original }), CARD_THEMES.classic, (t, f) => worst(t, f) * 3);
    const name = layout.boxes.find((b) => b.id === 'displayName')!;
    if (name.kind !== 'text') throw new Error('expected text');
    expect(name.text.endsWith('…')).toBe(true);
    const body = name.text.slice(0, -1).trimEnd();
    const graphemes = [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(original)].map((g) => g.segment);
    const prefixes = graphemes.map((_, i) => graphemes.slice(0, i + 1).join('').trimEnd());
    expect(prefixes).toContain(body);
  });

  it('includes every required element', () => {
    const ids = computeLayout(base(), CARD_THEMES.golden, worst).boxes.map((b) => b.id).sort();
    expect(ids).toEqual(
      ['art', 'brand', 'cardId', 'characterName', 'displayName', 'event', 'rarity', 'title', 'trait0', 'trait1', 'trait2'].sort(),
    );
  });

  it('is deterministic', () => {
    expect(computeLayout(base(), CARD_THEMES.galactic, worst)).toEqual(computeLayout(base(), CARD_THEMES.galactic, worst));
  });
});
