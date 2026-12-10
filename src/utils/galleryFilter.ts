import type { CharacterId } from '../data/characters';
import type { CardDoc } from '../services/cardRepository';

const norm = (s: string) => s.normalize('NFC').toLocaleLowerCase().trim();

/** Client-side filter over the loaded cards (the latest 60). */
export function filterCards(cards: readonly CardDoc[], characterId: CharacterId | null, search: string): CardDoc[] {
  const q = norm(search);
  return cards.filter((c) => (!characterId || c.characterId === characterId) && (!q || norm(c.displayName).includes(q)));
}

/** The spotlight for a given tick: featured cards in turn, or the latest cards when none are featured. */
export function spotlightAt(featured: readonly CardDoc[], latest: readonly CardDoc[], tick: number): CardDoc | null {
  const pool = featured.length ? featured : latest;
  if (!pool.length) return null;
  return pool[((tick % pool.length) + pool.length) % pool.length] ?? null;
}
