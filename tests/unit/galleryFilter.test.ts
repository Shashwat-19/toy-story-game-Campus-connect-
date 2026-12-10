import { describe, expect, it } from 'vitest';
import type { CardDoc } from '../../src/services/cardRepository';
import { filterCards, spotlightAt } from '../../src/utils/galleryFilter';

const card = (cardId: string, displayName: string, characterId: CardDoc['characterId'], featured = false): CardDoc => ({
  cardId, displayName, characterId, cardTheme: 'classic', rarity: 'common', eventName: 'F', eventYear: 2027,
  characterName: '', personalityTitle: '', traits: [], createdAt: null, galleryOptIn: true, galleryStatus: 'approved', featured,
});

const cards = [card('a000000001', 'Asha', 'kite'), card('a000000002', 'Ravi', 'teddy'), card('a000000003', 'ASHWIN', 'kite', true), card('a000000004', 'अनन्या', 'teddy')];

describe('filterCards', () => {
  it('returns everything with no filter', () => {
    expect(filterCards(cards, null, '')).toHaveLength(4);
  });
  it('filters by character', () => {
    expect(filterCards(cards, 'teddy', '').map((c) => c.displayName)).toEqual(['Ravi', 'अनन्या']);
  });
  it('searches names case-insensitively, ignoring outer spaces', () => {
    expect(filterCards(cards, null, '  ash ').map((c) => c.displayName)).toEqual(['Asha', 'ASHWIN']);
  });
  it('combines search and character', () => {
    expect(filterCards(cards, 'kite', 'win').map((c) => c.displayName)).toEqual(['ASHWIN']);
  });
  it('matches non-Latin names', () => {
    expect(filterCards(cards, null, 'अन').map((c) => c.displayName)).toEqual(['अनन्या']);
  });
});

describe('spotlightAt', () => {
  it('cycles through featured cards', () => {
    const featured = [cards[2]!, cards[0]!];
    expect([0, 1, 2].map((i) => spotlightAt(featured, cards, i)?.cardId)).toEqual(['a000000003', 'a000000001', 'a000000003']);
  });
  it('falls back to the latest cards when none are featured', () => {
    expect(spotlightAt([], cards, 1)?.cardId).toBe('a000000002');
  });
  it('returns null with no cards at all', () => {
    expect(spotlightAt([], [], 3)).toBeNull();
  });
});
