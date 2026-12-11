import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  Timestamp, collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, increment, limit, orderBy, query, serverTimestamp,
  setDoc, updateDoc, where, writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { rarityFor } from '../../src/utils/hash';
import { EVENT, createCard, newId, seedConfig, setupEnv, validCard } from './helpers';

let env: RulesTestEnvironment;
const fs = (ctx: { firestore(): unknown }) => ctx.firestore() as Firestore;
const user = (uid: string) => fs(env.authenticatedContext(uid));
const admin = () => fs(env.authenticatedContext('boss', { admin: true }));
const anon = () => fs(env.unauthenticatedContext());

async function backdateUser(uid: string, secondsAgo: number, cardCount?: number) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const data: Record<string, unknown> = { lastCardAt: Timestamp.fromMillis(Date.now() - secondsAgo * 1000) };
    if (cardCount !== undefined) data.cardCount = cardCount;
    await setDoc(doc(fs(ctx), 'users', uid), data, { merge: true });
  });
}

async function seedCard(over: Record<string, unknown> = {}) {
  const id = newId('s');
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(fs(ctx), 'cards', id), { ...validCard(id, over), createdAt: Timestamp.now() });
  });
  return id;
}

beforeAll(async () => {
  env = await setupEnv();
});
afterAll(async () => {
  await env.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
  await seedConfig(env);
});

describe('card create', () => {
  it('allows a valid opted-in first card', async () => {
    await assertSucceeds(createCard(user('u1'), 'u1', validCard(newId())));
  });

  it('allows a valid private card', async () => {
    await assertSucceeds(createCard(user('u2'), 'u2', validCard(newId(), { galleryOptIn: false })));
  });

  it.each([
    ['Devanagari name', 'अनन्या'],
    ['Tamil name', 'தமிழ்'],
    ['20 Devanagari letters', 'अ'.repeat(20)],
    ['20 wide latin letters', 'W'.repeat(20)],
    ['punctuation', 'Jean-Luc R. o_o'],
  ])('accepts a %s', async (_l, displayName) => {
    await assertSucceeds(createCard(user('u3'), 'u3', validCard(newId(), { displayName })));
  });

  it('rejects a card id that does not match the document id', async () => {
    const db = user('u4');
    const pathId = newId();
    const batch = writeBatch(db);
    batch.set(doc(db, 'cards', pathId), { ...validCard(pathId), cardId: newId() });
    batch.set(doc(db, 'users', 'u4'), { lastCardAt: serverTimestamp(), cardCount: increment(1), lastCardId: pathId }, { merge: true });
    await assertFails(batch.commit());
  });

  it.each([
    ['an extra field', { email: 'a@b.c' }],
    ['an unknown theme', { cardTheme: 'neon' }],
    ['featured set by the client', { featured: true }],
    ['a hidden status', { galleryStatus: 'hidden' }],
    ['status not matching opt-in', { galleryOptIn: true, galleryStatus: 'private' }],
    ['opt-in not boolean', { galleryOptIn: 'yes', galleryStatus: 'approved' }],
    ['a client timestamp', { createdAt: Timestamp.now() }],
    ['an HTML name', { displayName: '<b>hi</b>' }],
    ['a 21-character name', { displayName: 'W'.repeat(21) }],
    ['an empty name', { displayName: '' }],
    ['a name with outer spaces', { displayName: ' Asha ' }],
    ['an emoji name', { displayName: 'hi 🙂' }],
    ['traits from another character', { traits: ['Logic', 'Wit', 'Strategy'] }],
    ['a made-up title', { personalityTitle: 'The Best' }],
    ['an unknown character', { characterId: 'robot' }],
    ['the wrong event name', { eventName: 'Other Fest' }],
    ['the wrong event year', { eventYear: 2030 }],
  ])('rejects %s', async (_l, over) => {
    await assertFails(createCard(user('u5'), 'u5', validCard(newId(), over)));
  });

  it('rejects a forged rarity', async () => {
    const id = newId();
    const wrong = rarityFor(id) === 'legendary' ? 'common' : 'legendary';
    await assertFails(createCard(user('u6'), 'u6', validCard(id, { rarity: wrong })));
  });

  it('accepts each rarity when it matches the CRC-32 rule', async () => {
    const want = new Set(['common', 'rare', 'legendary']);
    for (let i = 0; i < 400 && want.size; i++) {
      const id = `rarity${String(i).padStart(4, '0')}`;
      const r = rarityFor(id);
      if (!want.has(r)) continue;
      want.delete(r);
      await assertSucceeds(createCard(user(`r${i}`), `r${i}`, validCard(id)));
    }
    expect(want.size).toBe(0);
  });

  it('rejects an unauthenticated create', async () => {
    await assertFails(createCard(anon(), 'nobody', validCard(newId())));
  });

  it('rejects a card written without the users/{uid} update', async () => {
    await assertFails(createCard(user('u7'), 'u7', validCard(newId()), false));
  });

  it('rejects writing the card against someone else’s user doc', async () => {
    await assertFails(createCard(user('u8'), 'someone-else', validCard(newId())));
  });

  it('rejects a card when config/event is missing', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => deleteDoc(doc(fs(ctx), 'config/event')));
    await assertFails(createCard(user('u9'), 'u9', validCard(newId())));
  });
});

describe('rate limit', () => {
  it('rejects a second card within 10 s, then allows it after 10 s', async () => {
    const db = user('rl');
    await assertSucceeds(createCard(db, 'rl', validCard(newId())));
    await assertFails(createCard(db, 'rl', validCard(newId())));
    await backdateUser('rl', 11);
    await assertSucceeds(createCard(db, 'rl', validCard(newId())));
  });

  // Review finding: every create in one batch saw the same users/{uid} before/after,
  // so one batch could write hundreds of cards with a single counter bump.
  it('rejects two cards in one batch with a single counter bump', async () => {
    const db = user('multi');
    const batch = writeBatch(db);
    const a = newId('m');
    const b = newId('m');
    batch.set(doc(db, 'cards', a), validCard(a));
    batch.set(doc(db, 'cards', b), validCard(b));
    batch.set(doc(db, 'users', 'multi'), { lastCardAt: serverTimestamp(), cardCount: increment(1) }, { merge: true });
    await assertFails(batch.commit());
  });

  it('rejects two cards in one batch even when the users doc names one of them', async () => {
    const db = user('multi2');
    const batch = writeBatch(db);
    const a = newId('m');
    const b = newId('m');
    batch.set(doc(db, 'cards', a), validCard(a));
    batch.set(doc(db, 'cards', b), validCard(b));
    batch.set(doc(db, 'users', 'multi2'), { lastCardAt: serverTimestamp(), cardCount: increment(1), lastCardId: a }, { merge: true });
    await assertFails(batch.commit());
  });

  it('rejects a counter bump that names a card not created in the same write', async () => {
    const old = await seedCard();
    await backdateUser('stale', 60, 1);
    await assertFails(setDoc(doc(user('stale'), 'users', 'stale'), { lastCardAt: serverTimestamp(), cardCount: increment(1), lastCardId: old }, { merge: true }));
  });

  it('rejects a sixth card', async () => {
    await backdateUser('cap', 60, 5);
    await assertFails(createCard(user('cap'), 'cap', validCard(newId())));
  });

  it('allows the fifth card', async () => {
    await backdateUser('cap4', 60, 4);
    await assertSucceeds(createCard(user('cap4'), 'cap4', validCard(newId())));
  });

  it('rejects resetting cardCount from the client', async () => {
    await backdateUser('reset', 60, 5);
    await assertFails(setDoc(doc(user('reset'), 'users', 'reset'), { lastCardAt: Timestamp.now(), cardCount: 0 }));
  });

  it('rejects deleting the users doc', async () => {
    await backdateUser('del', 60, 2);
    await assertFails(deleteDoc(doc(user('del'), 'users', 'del')));
  });
});

describe('card read, update, delete', () => {
  it('lets anyone get a card by id', async () => {
    const id = await seedCard({ galleryOptIn: false });
    await assertSucceeds(getDoc(doc(anon(), 'cards', id)));
  });

  it('rejects updates and deletes by the public and the owner', async () => {
    const id = await seedCard();
    for (const db of [anon(), user('owner')]) {
      await assertFails(updateDoc(doc(db, 'cards', id), { displayName: 'Changed' }));
      await assertFails(updateDoc(doc(db, 'cards', id), { featured: true }));
      await assertFails(updateDoc(doc(db, 'cards', id), { galleryStatus: 'hidden' }));
      await assertFails(deleteDoc(doc(db, 'cards', id)));
    }
  });

  it('rejects re-creating an existing card id (create-only)', async () => {
    const id = await seedCard();
    await assertFails(createCard(user('again'), 'again', validCard(id)));
  });
});

describe('gallery list queries', () => {
  const gallery = (db: Firestore) =>
    query(collection(db, 'cards'), where('galleryStatus', '==', 'approved'), orderBy('createdAt', 'desc'), limit(60));

  it('allows the approved-only query for anyone', async () => {
    await seedCard();
    await assertSucceeds(getDocs(gallery(anon())));
  });

  it('allows counting approved cards per character', async () => {
    await assertSucceeds(
      getCountFromServer(query(collection(anon(), 'cards'), where('galleryStatus', '==', 'approved'), where('characterId', '==', 'kite'))),
    );
  });

  it('rejects a list without the approved filter', async () => {
    await assertFails(getDocs(query(collection(anon(), 'cards'), limit(60))));
    await assertFails(getDocs(query(collection(user('x'), 'cards'), where('galleryStatus', '==', 'private'))));
    await assertFails(getCountFromServer(collection(anon(), 'cards')));
  });

  it('rejects the gallery query when the gallery is disabled', async () => {
    await seedConfig(env, false);
    await assertFails(getDocs(gallery(anon())));
  });
});

describe('admin', () => {
  it('can hide, re-approve and feature an opted-in card', async () => {
    const id = await seedCard();
    await assertSucceeds(updateDoc(doc(admin(), 'cards', id), { galleryStatus: 'hidden' }));
    await assertSucceeds(updateDoc(doc(admin(), 'cards', id), { galleryStatus: 'approved', featured: true }));
  });

  it('cannot change other fields or approve a private card', async () => {
    const id = await seedCard();
    await assertFails(updateDoc(doc(admin(), 'cards', id), { displayName: 'Renamed' }));
    await assertFails(updateDoc(doc(admin(), 'cards', id), { galleryStatus: 'private' }));
    const priv = await seedCard({ galleryOptIn: false });
    await assertFails(updateDoc(doc(admin(), 'cards', priv), { galleryStatus: 'approved' }));
    await assertFails(deleteDoc(doc(admin(), 'cards', id)));
  });

  it('can list and count everything for stats', async () => {
    await seedCard({ galleryOptIn: false });
    await assertSucceeds(getDocs(query(collection(admin(), 'cards'), orderBy('createdAt', 'desc'), limit(20))));
    await assertSucceeds(getCountFromServer(collection(admin(), 'cards')));
    await assertSucceeds(getCountFromServer(collection(admin(), 'users')));
  });

  it('can write a valid event config; non-admins cannot', async () => {
    const cfg = { ...EVENT, galleryEnabled: false };
    await assertSucceeds(setDoc(doc(admin(), 'config/event'), cfg));
    await assertFails(setDoc(doc(user('x'), 'config/event'), cfg));
    await assertFails(setDoc(doc(anon(), 'config/event'), cfg));
    await assertFails(setDoc(doc(admin(), 'config/event'), { ...cfg, extra: 1 }));
    await assertFails(setDoc(doc(admin(), 'config/event'), { ...cfg, eventYear: '2027' }));
  });

  it('lets anyone read config/event', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'config/event')));
  });

  it('rejects admin-only reads for non-admins', async () => {
    await assertFails(getCountFromServer(collection(user('x'), 'users')));
    await assertFails(getDocs(query(collection(user('x'), 'cards'), orderBy('createdAt', 'desc'), limit(20))));
  });

  it('does not treat admin: "true" (string) as admin', async () => {
    const id = await seedCard();
    const fake = fs(env.authenticatedContext('faker', { admin: 'true' }));
    await assertFails(updateDoc(doc(fake, 'cards', id), { featured: true }));
  });
});

describe('users/{uid}', () => {
  it('is readable by its owner and admins only', async () => {
    await backdateUser('me', 60, 1);
    await assertSucceeds(getDoc(doc(user('me'), 'users', 'me')));
    await assertSucceeds(getDoc(doc(admin(), 'users', 'me')));
    await assertFails(getDoc(doc(user('you'), 'users', 'me')));
    await assertFails(getDoc(doc(anon(), 'users', 'me')));
  });
});
