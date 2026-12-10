/**
 * Typed access to Vite env vars. Firebase variables are validated lazily
 * (only when Firebase is first used), so screens that don't need the backend
 * still load without a .env file.
 */

type Raw = Record<string, string | boolean | undefined>;

export interface AppEnv {
  /** Absolute origin used in QR codes and share links, without a trailing slash. */
  publicBaseUrl: string | null;
  useEmulators: boolean;
  /** First-paint fallback until config/event loads from Firestore. */
  eventName: string;
  eventYear: number | null;
}

export interface FirebaseEnv {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function readEnv(raw: Raw): AppEnv {
  const base = str(raw.VITE_PUBLIC_BASE_URL).replace(/\/+$/, '');
  const year = Number.parseInt(str(raw.VITE_EVENT_YEAR), 10);
  return {
    publicBaseUrl: /^https?:\/\/[^/]+/i.test(base) ? base : null,
    useEmulators: str(raw.VITE_USE_EMULATORS) === 'true',
    eventName: str(raw.VITE_EVENT_NAME),
    eventYear: Number.isFinite(year) ? year : null,
  };
}

const FIREBASE_KEYS: [keyof FirebaseEnv, string][] = [
  ['apiKey', 'VITE_FIREBASE_API_KEY'],
  ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
  ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
  ['storageBucket', 'VITE_FIREBASE_STORAGE_BUCKET'],
  ['messagingSenderId', 'VITE_FIREBASE_MESSAGING_SENDER_ID'],
  ['appId', 'VITE_FIREBASE_APP_ID'],
];

export function readFirebaseEnv(raw: Raw): FirebaseEnv {
  const missing = FIREBASE_KEYS.filter(([, name]) => !str(raw[name])).map(([, name]) => name);
  if (missing.length) {
    throw new Error(`Missing Firebase settings: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
  }
  return Object.fromEntries(FIREBASE_KEYS.map(([key, name]) => [key, str(raw[name])])) as unknown as FirebaseEnv;
}

export const env: AppEnv = readEnv(import.meta.env);
export const getFirebaseEnv = (): FirebaseEnv => readFirebaseEnv(import.meta.env);
