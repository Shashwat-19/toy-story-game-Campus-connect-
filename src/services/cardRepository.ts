/**
 * Reads and writes card documents. The *With functions take a Firestore
 * instance so they can be tested against the emulator; the plain ones use the
 * app's Firebase client.
 */
import {
  FirestoreError,
  Timestamp,
  doc,
  getDoc,
  getDocFromServer,
  increment,
  serverTimestamp,
  writeBatch,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore';
import { getCharacter, isCharacterId } from '../data/characters';
import { isThemeId } from '../data/cardThemes';
import { RARITIES, type Rarity } from '../utils/hash';
import { NAME_REGEX } from '../utils/validation';
import type { CardData } from './cardGenerator';
import { ensureAnonUser, getFirebase } from './firebase';

export { CARD_ID_RE } from './cardIds';
import { CARD_ID_RE } from './cardIds';
export const RATE_LIMIT_MS = 10_000;
export const MAX_CARDS_PER_USER = 5;

export type GalleryStatus = 'private' | 'approved' | 'hidden';

export interface CardDoc extends CardData {
  characterName: string;
  personalityTitle: string;
  traits: string[];
  createdAt: Date | null;
  galleryOptIn: boolean;
  galleryStatus: GalleryStatus;
  featured: boolean;
}

export type SaveErrorKind = 'offline' | 'rate_limited' | 'limit_reached' | 'not_configured' | 'unknown';

export class SaveError extends Error {
  override name = 'SaveError';
  constructor(
    readonly kind: SaveErrorKind,
    message: string,
    readonly retryInMs?: number,
  ) {
    super(message);
  }
}

export type SaveInput = CardData & { galleryOptIn: boolean };

function cardRecord(input: SaveInput): DocumentData {
  const c = getCharacter(input.characterId);
  return {
    cardId: input.cardId,
    displayName: input.displayName,
    characterId: input.characterId,
    characterName: c.name,
    personalityTitle: c.title,
    traits: [...c.traits],
    cardTheme: input.cardTheme,
    rarity: input.rarity,
    eventName: input.eventName,
    eventYear: input.eventYear,
    createdAt: serverTimestamp(),
    galleryOptIn: input.galleryOptIn,
    galleryStatus: input.galleryOptIn ? 'approved' : 'private',
    featured: false,
  };
}

const code = (e: unknown) => (e instanceof FirestoreError ? e.code : (e as { code?: string })?.code);

/** Works out why the server refused a card, using data the user is allowed to read. */
async function explainDenied(db: Firestore, uid: string): Promise<SaveError> {
  try {
    const [cfg, user] = await Promise.all([getDocFromServer(doc(db, 'config', 'event')), getDocFromServer(doc(db, 'users', uid))]);
    if (!cfg.exists()) return new SaveError('not_configured', 'The event isn’t set up yet. Please ask an organiser.');
    const u = user.data();
    if (u && typeof u.cardCount === 'number' && u.cardCount >= MAX_CARDS_PER_USER) {
      return new SaveError('limit_reached', 'You’ve made the maximum number of cards on this device.');
    }
    if (u?.lastCardAt instanceof Timestamp) {
      const wait = u.lastCardAt.toMillis() + RATE_LIMIT_MS - Date.now();
      if (wait > 0) return new SaveError('rate_limited', 'Just a moment…', Math.min(RATE_LIMIT_MS, wait + 500));
    }
  } catch {
    /* fall through */
  }
  return new SaveError('unknown', 'We couldn’t save your card. Please try again.');
}

/**
 * Writes the card and bumps users/{uid} in one batch. Safe to call again with
 * the same cardId: if the card already exists (e.g. the first ack was lost),
 * it resolves 'confirmed' without writing again.
 */
export async function saveCardWith(db: Firestore, uid: string, input: SaveInput): Promise<'confirmed'> {
  if (!CARD_ID_RE.test(input.cardId)) throw new SaveError('unknown', 'Invalid card id.');
  const batch = writeBatch(db);
  batch.set(doc(db, 'cards', input.cardId), cardRecord(input));
  // lastCardId ties this counter bump to this card (firestore.rules: one bump, one card).
  batch.set(doc(db, 'users', uid), { lastCardAt: serverTimestamp(), cardCount: increment(1), lastCardId: input.cardId }, { merge: true });
  try {
    await batch.commit();
    return 'confirmed';
  } catch (e) {
    const c = code(e);
    if (c === 'unavailable' || c === 'deadline-exceeded') {
      throw new SaveError('offline', 'You seem to be offline. We’ll keep trying.');
    }
    if (c === 'permission-denied') {
      try {
        const existing = await getDocFromServer(doc(db, 'cards', input.cardId));
        if (existing.exists()) return 'confirmed';
      } catch {
        throw new SaveError('offline', 'You seem to be offline. We’ll keep trying.');
      }
      throw await explainDenied(db, uid);
    }
    throw new SaveError('unknown', 'We couldn’t save your card. Please try again.');
  }
}

/** Validates untrusted Firestore data into a CardDoc, or null if it doesn't look like a card. */
export function parseCard(data: DocumentData | undefined): CardDoc | null {
  if (!data) return null;
  const ok =
    typeof data.cardId === 'string' &&
    CARD_ID_RE.test(data.cardId) &&
    typeof data.displayName === 'string' &&
    NAME_REGEX.test(data.displayName) &&
    isCharacterId(data.characterId) &&
    isThemeId(data.cardTheme) &&
    (RARITIES as readonly unknown[]).includes(data.rarity) &&
    typeof data.eventName === 'string' &&
    typeof data.eventYear === 'number';
  if (!ok) return null;
  const c = getCharacter(data.characterId);
  return {
    cardId: data.cardId,
    displayName: data.displayName,
    characterId: data.characterId,
    cardTheme: data.cardTheme,
    rarity: data.rarity as Rarity,
    eventName: data.eventName,
    eventYear: data.eventYear,
    characterName: c.name,
    personalityTitle: c.title,
    traits: [...c.traits],
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    galleryOptIn: data.galleryOptIn === true,
    galleryStatus: data.galleryStatus === 'approved' || data.galleryStatus === 'hidden' ? data.galleryStatus : 'private',
    featured: data.featured === true,
  };
}

export async function getCardWith(db: Firestore, cardId: string): Promise<CardDoc | null> {
  if (!CARD_ID_RE.test(cardId)) return null;
  const snap = await getDoc(doc(db, 'cards', cardId));
  return snap.exists() ? parseCard(snap.data()) : null;
}

/* App-level helpers using the shared client. */

/**
 * Only a network failure is "offline" (retried until it works). Anything else — e.g.
 * Firebase's limit of 100 new accounts per hour per IP on shared venue Wi-Fi — is
 * "unknown": a few retries, then "Try again", so a kiosk isn't stuck on "Saving…".
 */
function signInFailure(e: unknown): SaveError {
  const code = (e as { code?: unknown } | null)?.code;
  const offline = code === 'auth/network-request-failed' || (typeof navigator !== 'undefined' && navigator.onLine === false);
  return offline
    ? new SaveError('offline', 'You seem to be offline. We’ll keep trying.')
    : new SaveError('unknown', 'We couldn’t sign you in to save the card. Please try again in a minute.');
}

export async function saveCard(input: SaveInput): Promise<'confirmed'> {
  const uid = await ensureAnonUser().catch((e: unknown) => {
    throw signInFailure(e);
  });
  return saveCardWith(getFirebase().db, uid, input);
}

export function getCard(cardId: string): Promise<CardDoc | null> {
  return getCardWith(getFirebase().db, cardId);
}
