import { describe, expect, it } from 'vitest';
import { readEnv, readFirebaseEnv } from '../../src/config/env';

describe('readEnv', () => {
  it('strips a trailing slash from the public base URL', () => {
    expect(readEnv({ VITE_PUBLIC_BASE_URL: 'https://toys.example.com/' }).publicBaseUrl).toBe('https://toys.example.com');
  });
  it('leaves publicBaseUrl null when unset or not http(s)', () => {
    expect(readEnv({}).publicBaseUrl).toBeNull();
    expect(readEnv({ VITE_PUBLIC_BASE_URL: 'blob:abc' }).publicBaseUrl).toBeNull();
  });
  it('parses the emulator flag and event fallback', () => {
    const e = readEnv({ VITE_USE_EMULATORS: 'true', VITE_EVENT_NAME: 'Fest', VITE_EVENT_YEAR: '2027' });
    expect(e).toMatchObject({ useEmulators: true, eventName: 'Fest', eventYear: 2027 });
    expect(readEnv({ VITE_EVENT_YEAR: 'abc' }).eventYear).toBeNull();
  });
});

describe('readFirebaseEnv', () => {
  const full = {
    VITE_FIREBASE_API_KEY: 'k',
    VITE_FIREBASE_AUTH_DOMAIN: 'd',
    VITE_FIREBASE_PROJECT_ID: 'p',
    VITE_FIREBASE_STORAGE_BUCKET: 's',
    VITE_FIREBASE_MESSAGING_SENDER_ID: 'm',
    VITE_FIREBASE_APP_ID: 'a',
  };
  it('returns the Firebase config when every variable is set', () => {
    expect(readFirebaseEnv(full)).toEqual({
      apiKey: 'k', authDomain: 'd', projectId: 'p', storageBucket: 's', messagingSenderId: 'm', appId: 'a',
    });
  });
  it('names every missing variable in the error', () => {
    expect(() => readFirebaseEnv({ VITE_FIREBASE_API_KEY: 'k' })).toThrow(/VITE_FIREBASE_AUTH_DOMAIN.*VITE_FIREBASE_APP_ID/s);
  });
});
