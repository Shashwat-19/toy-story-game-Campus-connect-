/**
 * Firebase client. Import this module dynamically from UI code so Home never
 * waits for the Firebase SDK.
 */
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously, signOut, type Auth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { env, getFirebaseEnv, type FirebaseEnv } from '../config/env';

export interface FirebaseHandles {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

const EMULATOR_CONFIG: FirebaseEnv = {
  apiKey: 'demo-key',
  authDomain: 'demo-toy-universe.firebaseapp.com',
  projectId: 'demo-toy-universe',
  storageBucket: 'demo-toy-universe.appspot.com',
  messagingSenderId: '0',
  appId: 'demo-app',
};

let handles: FirebaseHandles | null = null;

export function getFirebase(): FirebaseHandles {
  if (handles) return handles;
  let config: FirebaseEnv;
  try {
    config = getFirebaseEnv();
  } catch (e) {
    if (!env.useEmulators) throw e;
    config = EMULATOR_CONFIG;
  }
  const app = initializeApp(config);
  const auth = getAuth(app);
  // Persistent cache: pending writes and cached reads survive a flaky event Wi-Fi and reloads.
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (env.useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  handles = { app, auth, db };
  return handles;
}

/** Signs in anonymously if needed and returns the uid. */
export async function ensureAnonUser(): Promise<string> {
  const { auth } = getFirebase();
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser.uid;
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

/** Kiosk reset: a new anonymous user per player, so per-user limits apply per person. */
export async function freshAnonUser(): Promise<string> {
  const { auth } = getFirebase();
  await auth.authStateReady();
  if (auth.currentUser) await signOut(auth);
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}
