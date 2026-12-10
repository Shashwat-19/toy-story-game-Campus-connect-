import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { Timestamp, collection, doc, getCountFromServer, getDoc, setDoc, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SaveError, getCardWith, saveCardWith } from '../../src/services/cardRepository';
import { rarityFor } from '../../src/utils/hash';
import { EVENT, newId, seedConfig, setupEnv } from './helpers';

let env: RulesTestEnvironment;
const db = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
const input = (cardId: string, galleryOptIn = true) => ({
  cardId,
  displayName: 'Asha',
  characterId: 'teddy' as const,
  cardTheme: 'golden' as const,
  rarity: rarityFor(cardId),
  ...EVENT,
  galleryOptIn,
});

beforeAll(async () => {
  env = await setupEnv();
});
afterAll(async () => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seedConfig(env);
});

describe('saveCardWith', () => {
  it('saves a card with the denormalised character fields', async () => {
    const id = newId('r');
    await expect(saveCardWith(db('a'), 'a', input(id))).resolves.toBe('confirmed');
    const card = await getCardWith(db('reader'), id);
    expect(card).toMatchObject({ cardId: id, characterName: 'Teddy Bear', personalityTitle: 'The Gentle Overthinker', galleryStatus: 'approved', featured: false });
    expect(card?.createdAt).toBeInstanceOf(Date);
  });

  it('is idempotent: saving the same card id again confirms without a second write', async () => {
    const id = newId('r');
    await saveCardWith(db('b'), 'b', input(id));
    await expect(saveCardWith(db('b'), 'b', input(id))).resolves.toBe('confirmed');
    let cardCount: unknown;
    await env.withSecurityRulesDisabled(async (ctx) => {
      cardCount = (await getDoc(doc(ctx.firestore() as unknown as Firestore, 'users/b'))).data()?.cardCount;
    });
    expect(cardCount).toBe(1);
  });

  it('reports rate_limited with the wait time for a second card within 10 s', async () => {
    await saveCardWith(db('c'), 'c', input(newId('r')));
    const err = await saveCardWith(db('c'), 'c', input(newId('r'))).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SaveError);
    expect((err as SaveError).kind).toBe('rate_limited');
    expect((err as SaveError).retryInMs).toBeGreaterThan(0);
    expect((err as SaveError).retryInMs).toBeLessThanOrEqual(10_000);
  });

  it('reports limit_reached after five cards', async () => {
    await env.withSecurityRulesDisabled(async (ctx) =>
      setDoc(doc(ctx.firestore() as unknown as Firestore, 'users/d'), { cardCount: 5, lastCardAt: Timestamp.fromMillis(Date.now() - 60_000) }),
    );
    const err = await saveCardWith(db('d'), 'd', input(newId('r'))).catch((e: unknown) => e);
    expect((err as SaveError).kind).toBe('limit_reached');
  });

  it('reports not_configured when config/event is missing', async () => {
    await env.clearFirestore();
    const err = await saveCardWith(db('e'), 'e', input(newId('r'))).catch((e: unknown) => e);
    expect((err as SaveError).kind).toBe('not_configured');
  });

  it('writes exactly one card per id', async () => {
    const id = newId('r');
    await saveCardWith(db('f'), 'f', input(id, false));
    await saveCardWith(db('f'), 'f', input(id, false));
    let count = -1;
    await env.withSecurityRulesDisabled(async (ctx) => {
      count = (await getCountFromServer(collection(ctx.firestore() as unknown as Firestore, 'cards'))).data().count;
    });
    expect(count).toBe(1);
  });
});

describe('getCardWith', () => {
  it('returns null for a malformed id without querying', async () => {
    expect(await getCardWith(db('x'), '../users/a')).toBeNull();
  });
  it('returns null for an unknown id', async () => {
    expect(await getCardWith(db('x'), 'Zz00000000')).toBeNull();
  });
});
