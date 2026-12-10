import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { Timestamp, doc, setDoc, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { CardDoc } from '../../src/services/cardRepository';
import { countGallery, watchFeatured, watchGallery } from '../../src/services/galleryService';
import { newId, seedConfig, setupEnv, validCard } from './helpers';

let env: RulesTestEnvironment;
const viewer = () => env.unauthenticatedContext().firestore() as unknown as Firestore;

async function seed(over: Record<string, unknown> = {}, characterId: CardDoc['characterId'] = 'kite', ageMs = 0) {
  const id = newId('g');
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore() as unknown as Firestore, 'cards', id), {
      ...validCard(id, over, characterId),
      createdAt: Timestamp.fromMillis(Date.now() - ageMs),
    });
  });
  return id;
}

function next<T>(subscribe: (cb: (v: T) => void, err: (e: Error) => void) => () => void, until: (v: T) => boolean): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timed out')), 8000);
    const stop = subscribe(
      (v) => {
        if (until(v)) {
          clearTimeout(timer);
          stop();
          resolve(v);
        }
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

beforeAll(async () => {
  env = await setupEnv();
});
afterAll(async () => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seedConfig(env);
});

describe('watchGallery', () => {
  it('lists approved cards newest first and leaves private ones out', async () => {
    const old = await seed({}, 'kite', 60_000);
    const fresh = await seed({}, 'teddy', 0);
    await seed({ galleryOptIn: false });
    const cards = await next<CardDoc[]>((cb, err) => watchGallery(viewer(), cb, err), (c) => c.length >= 2);
    expect(cards.map((c) => c.cardId)).toEqual([fresh, old]);
  });

  it('delivers a newly approved card live, without re-subscribing', async () => {
    await seed();
    let seeded = false;
    const cards = await next<CardDoc[]>(
      (cb, err) =>
        watchGallery(
          viewer(),
          (c) => {
            if (!seeded) {
              seeded = true;
              void seed({ displayName: 'Newbie' });
            }
            cb(c);
          },
          err,
        ),
      (c) => c.some((x) => x.displayName === 'Newbie'),
    );
    expect(cards.length).toBe(2);
  });

  it('reports permission-denied when the gallery is disabled', async () => {
    await seedConfig(env, false);
    const err = await next<CardDoc[]>((cb, e) => watchGallery(viewer(), cb, e), () => true).catch((e: { code?: string }) => e);
    expect((err as { code?: string }).code).toBe('permission-denied');
  });
});

describe('watchFeatured', () => {
  it('returns only featured approved cards', async () => {
    await seed();
    const star = await seed({ featured: true });
    const featured = await next<CardDoc[]>((cb, err) => watchFeatured(viewer(), 10, cb, err), (c) => c.length > 0);
    expect(featured.map((c) => c.cardId)).toEqual([star]);
  });
});

describe('countGallery', () => {
  it('counts approved cards in total and per character', async () => {
    await seed({}, 'kite');
    await seed({}, 'kite');
    await seed({}, 'teddy');
    await seed({ galleryOptIn: false }, 'teddy');
    const counts = await countGallery(viewer());
    expect(counts.total).toBe(3);
    expect(counts.perCharacter.kite).toBe(2);
    expect(counts.perCharacter.teddy).toBe(1);
    expect(counts.perCharacter['chess-knight']).toBe(0);
  });
});
