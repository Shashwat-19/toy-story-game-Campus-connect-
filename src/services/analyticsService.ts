/**
 * Admin-only reads and writes. Every call is also enforced by firestore.rules:
 * these functions fail with permission-denied for non-admins.
 * Stats use aggregation queries (getCountFromServer) — no client-side counters.
 */
import {
  collection,
  doc,
  getCountFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore,
  type FirestoreError,
  type Query,
} from 'firebase/firestore';
import { CHARACTER_IDS, type CharacterId } from '../data/characters';
import type { EventConfig } from '../hooks/useEventConfig';
import { CARD_ID_RE } from './cardIds';
import { parseCard, type CardDoc } from './cardRepository';

export interface AdminStats {
  participants: number;
  totalCards: number;
  perCharacter: Record<CharacterId, number>;
  optIn: number;
}

export async function getStats(db: Firestore): Promise<AdminStats> {
  const cards = collection(db, 'cards');
  const count = async (q: Query) => (await getCountFromServer(q)).data().count;
  const [participants, totalCards, optIn, ...each] = await Promise.all([
    count(collection(db, 'users')),
    count(cards),
    count(query(cards, where('galleryOptIn', '==', true))),
    ...CHARACTER_IDS.map((id) => count(query(cards, where('characterId', '==', id)))),
  ]);
  return {
    participants: participants!,
    totalCards: totalCards!,
    optIn: optIn!,
    perCharacter: Object.fromEntries(CHARACTER_IDS.map((id, i) => [id, each[i]!])) as Record<CharacterId, number>,
  };
}

export function mostPopular(perCharacter: Record<CharacterId, number>): CharacterId | null {
  let best: CharacterId | null = null;
  for (const id of CHARACTER_IDS) if ((perCharacter[id] ?? 0) > (best ? perCharacter[best] : 0)) best = id;
  return best;
}

export function watchRecentCards(db: Firestore, max: number, next: (cards: CardDoc[]) => void, fail: (e: FirestoreError) => void): () => void {
  return onSnapshot(
    query(collection(db, 'cards'), orderBy('createdAt', 'desc'), limit(max)),
    (s) => next(s.docs.map((d) => parseCard(d.data())).filter((c): c is CardDoc => c !== null)),
    fail,
  );
}

export type Moderation = { galleryStatus?: 'approved' | 'hidden'; featured?: boolean };

export async function setCardModeration(db: Firestore, cardId: string, patch: Moderation): Promise<void> {
  if (!CARD_ID_RE.test(cardId)) throw new Error('That doesn’t look like a card ID.');
  await updateDoc(doc(db, 'cards', cardId), patch);
}

/** Accepts a bare card id or a full /card/<id> link. */
export function extractCardId(input: string): string | null {
  const m = /^(?:.*\/card\/)?([A-Za-z0-9_-]{10})\/?$/.exec(input.trim());
  return m ? m[1]! : null;
}

export function validateEventConfig(cfg: EventConfig): void {
  const name = cfg.eventName.trim();
  if (name.length < 1 || name.length > 60) throw new Error('Event name must be 1–60 characters.');
  if (!Number.isInteger(cfg.eventYear) || cfg.eventYear < 2020 || cfg.eventYear > 2100) throw new Error('Event year must be between 2020 and 2100.');
}

export async function saveEventConfig(db: Firestore, cfg: EventConfig): Promise<void> {
  validateEventConfig(cfg);
  await setDoc(doc(db, 'config', 'event'), { eventName: cfg.eventName.trim(), eventYear: cfg.eventYear, galleryEnabled: cfg.galleryEnabled });
}
