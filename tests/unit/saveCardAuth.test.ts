import { beforeEach, describe, expect, it, vi } from 'vitest';

const ensureAnonUser = vi.fn<() => Promise<string>>();
vi.mock('../../src/services/firebase', () => ({ ensureAnonUser: () => ensureAnonUser(), getFirebase: () => ({ db: {} }) }));
const { saveCard, SaveError } = await import('../../src/services/cardRepository');

const input = {
  cardId: 'AbCdEfGh12', displayName: 'Asha', characterId: 'kite', cardTheme: 'classic', eventName: 'Fest', eventYear: 2027, galleryOptIn: false,
} as unknown as Parameters<typeof saveCard>[0];

const authError = (code: string) => Object.assign(new Error(code), { code });
// toMatchObject won't match an Error against a plain object, so read the kind directly.
const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e as Error & { kind?: string });

beforeEach(() => {
  ensureAnonUser.mockReset();
});

// Review finding: every sign-in failure became "offline", which retries for ever and,
// in kiosk mode, keeps "Next player" disabled — e.g. Firebase's 100 sign-ups/hour/IP limit.
describe('saveCard when anonymous sign-in fails', () => {
  it('treats a network failure as offline', async () => {
    ensureAnonUser.mockImplementation(() => Promise.reject(authError('auth/network-request-failed')));
    expect((await failure(saveCard(input)))?.kind).toBe('offline');
  });

  it('does not call the sign-up limit "offline"', async () => {
    ensureAnonUser.mockImplementation(() => Promise.reject(authError('auth/too-many-requests')));
    const e = await failure(saveCard(input));
    expect(e).toBeInstanceOf(SaveError);
    expect(e?.kind).toBe('unknown');
    expect(e?.message).toMatch(/sign/i);
  });

  it('does not call an unexpected auth error "offline"', async () => {
    ensureAnonUser.mockImplementation(() => Promise.reject(authError('auth/operation-not-allowed')));
    expect((await failure(saveCard(input)))?.kind).toBe('unknown');
  });
});
