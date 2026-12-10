import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { Timestamp, doc, getDoc, setDoc, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getStats, saveEventConfig, setCardModeration, watchRecentCards } from '../../src/services/analyticsService';
import type { CardDoc } from '../../src/services/cardRepository';
import { newId, seedConfig, setupEnv, validCard } from './helpers';

let env: RulesTestEnvironment;
const admin = () => env.authenticatedContext('boss', { admin: true }).firestore() as unknown as Firestore;
const raw = async (fn: (db: Firestore) => Promise<unknown>) => env.withSecurityRulesDisabled(async (ctx) => void (await fn(ctx.firestore() as unknown as Firestore)));

async function seedCard(characterId: CardDoc['characterId'], galleryOptIn: boolean, ageMs = 0) {
  const id = newId('a');
  await raw((db) => setDoc(doc(db, 'cards', id), { ...validCard(id, { galleryOptIn }, characterId), createdAt: Timestamp.fromMillis(Date.now() - ageMs) }));
  return id;
}

beforeAll(async () => {
  env = await setupEnv();
});
afterAll(async () => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seedConfig(env);
});

describe('getStats', () => {
  it('counts participants, cards, characters and opt-ins with aggregation queries', async () => {
    await seedCard('kite', true);
    await seedCard('kite', false);
    await seedCard('teddy', true);
    for (const u of ['u1', 'u2']) await raw((db) => setDoc(doc(db, 'users', u), { cardCount: 1, lastCardAt: Timestamp.now() }));
    const s = await getStats(admin());
    expect(s).toMatchObject({ participants: 2, totalCards: 3, optIn: 2 });
    expect(s.perCharacter.kite).toBe(2);
    expect(s.perCharacter.teddy).toBe(1);
    expect(s.perCharacter['tin-soldier']).toBe(0);
  });

  it('is refused for a non-admin', async () => {
    const db = env.authenticatedContext('nobody').firestore() as unknown as Firestore;
    await expect(getStats(db)).rejects.toMatchObject({ code: 'permission-denied' });
  });
});

describe('watchRecentCards', () => {
  it('streams the newest cards, private ones included, for admins', async () => {
    await seedCard('kite', false, 5000);
    const newest = await seedCard('teddy', true, 0);
    const cards = await new Promise<CardDoc[]>((resolve, reject) => {
      const stop = watchRecentCards(admin(), 20, (c) => {
        if (c.length === 2) {
          stop();
          resolve(c);
        }
      }, reject);
    });
    expect(cards[0]!.cardId).toBe(newest);
    expect(cards.map((c) => c.galleryStatus).sort()).toEqual(['approved', 'private']);
  });
});

describe('moderation and config', () => {
  it('hides, unhides and features an opted-in card', async () => {
    const id = await seedCard('kite', true);
    await setCardModeration(admin(), id, { galleryStatus: 'hidden' });
    await setCardModeration(admin(), id, { featured: true, galleryStatus: 'approved' });
    let data: Record<string, unknown> | undefined;
    await raw(async (db) => {
      data = (await getDoc(doc(db, 'cards', id))).data();
    });
    expect(data).toMatchObject({ galleryStatus: 'approved', featured: true });
  });

  it('saves a validated event config', async () => {
    await saveEventConfig(admin(), { eventName: 'Winter Fest', eventYear: 2028, galleryEnabled: false });
    let data: Record<string, unknown> | undefined;
    await raw(async (db) => {
      data = (await getDoc(doc(db, 'config', 'event'))).data();
    });
    expect(data).toEqual({ eventName: 'Winter Fest', eventYear: 2028, galleryEnabled: false });
  });

  it('rejects an invalid event config before writing', async () => {
    await expect(saveEventConfig(admin(), { eventName: '', eventYear: 2028, galleryEnabled: true })).rejects.toThrow(/name/i);
    await expect(saveEventConfig(admin(), { eventName: 'X', eventYear: 1999, galleryEnabled: true })).rejects.toThrow(/year/i);
  });
});
