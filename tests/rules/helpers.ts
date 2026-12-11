import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, increment, serverTimestamp, setDoc, writeBatch, type Firestore } from 'firebase/firestore';
import { getCharacter, type CharacterId } from '../../src/data/characters';
import { rarityFor } from '../../src/utils/hash';

export const PROJECT_ID = 'demo-toy-universe';
export const EVENT = { eventName: 'Test Fest', eventYear: 2027 };

export async function setupEnv(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync(process.env.RULES_FILE ?? 'firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
}

export async function seedConfig(env: RulesTestEnvironment, galleryEnabled = true) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore() as unknown as Firestore, 'config/event'), { ...EVENT, galleryEnabled });
  });
}

let n = 0;
/** Unique, valid 10-char card id. */
export function newId(prefix = 'c'): string {
  n += 1;
  return `${prefix}${String(n).padStart(9 - prefix.length + 1, '0')}`.slice(0, 10).padEnd(10, 'x');
}

export function validCard(cardId: string, over: Record<string, unknown> = {}, characterId: CharacterId = 'kite') {
  const c = getCharacter(characterId);
  const optIn = (over.galleryOptIn as boolean | undefined) ?? true;
  return {
    cardId,
    displayName: 'Asha',
    characterId,
    characterName: c.name,
    personalityTitle: c.title,
    traits: [...c.traits],
    cardTheme: 'classic',
    rarity: rarityFor(cardId),
    eventName: EVENT.eventName,
    eventYear: EVENT.eventYear,
    createdAt: serverTimestamp(),
    galleryOptIn: optIn,
    galleryStatus: optIn ? 'approved' : 'private',
    featured: false,
    ...over,
  };
}

/** The real client write: card + users/{uid} in one batch. */
export function createCard(db: Firestore, uid: string, card: Record<string, unknown>, withUser = true) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'cards', card.cardId as string), card);
  if (withUser) {
    batch.set(doc(db, 'users', uid), { lastCardAt: serverTimestamp(), cardCount: increment(1), lastCardId: card.cardId }, { merge: true });
  }
  return batch.commit();
}
