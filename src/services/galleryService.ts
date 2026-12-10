/**
 * Gallery reads. Every public query carries where('galleryStatus', '==', 'approved'),
 * which the security rules require.
 */
import {
  collection,
  getCountFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Firestore,
  type FirestoreError,
} from 'firebase/firestore';
import { CHARACTER_IDS, type CharacterId } from '../data/characters';
import { parseCard, type CardDoc } from './cardRepository';

export const GALLERY_LIMIT = 60;

const approved = (db: Firestore) => [collection(db, 'cards'), where('galleryStatus', '==', 'approved')] as const;

function toCards(docs: { data(): Record<string, unknown> }[]): CardDoc[] {
  return docs.map((d) => parseCard(d.data())).filter((c): c is CardDoc => c !== null);
}

export function watchGallery(db: Firestore, next: (cards: CardDoc[]) => void, fail: (e: FirestoreError) => void): () => void {
  const [col, isApproved] = approved(db);
  return onSnapshot(query(col, isApproved, orderBy('createdAt', 'desc'), limit(GALLERY_LIMIT)), (s) => next(toCards(s.docs)), fail);
}

export function watchFeatured(db: Firestore, max: number, next: (cards: CardDoc[]) => void, fail: (e: FirestoreError) => void): () => void {
  const [col, isApproved] = approved(db);
  return onSnapshot(
    query(col, isApproved, where('featured', '==', true), orderBy('createdAt', 'desc'), limit(max)),
    (s) => next(toCards(s.docs)),
    fail,
  );
}

export interface GalleryCounts {
  total: number;
  perCharacter: Record<CharacterId, number>;
}

/** Aggregation queries over approved cards (1 read per 1,000 entries each). */
export async function countGallery(db: Firestore): Promise<GalleryCounts> {
  const [col, isApproved] = approved(db);
  const [total, ...each] = await Promise.all([
    getCountFromServer(query(col, isApproved)),
    ...CHARACTER_IDS.map((id) => getCountFromServer(query(col, isApproved, where('characterId', '==', id)))),
  ]);
  const perCharacter = Object.fromEntries(CHARACTER_IDS.map((id, i) => [id, each[i]!.data().count])) as Record<CharacterId, number>;
  return { total: total!.data().count, perCharacter };
}
