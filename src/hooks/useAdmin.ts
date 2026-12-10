import { onAuthStateChanged, signInWithEmailAndPassword, signOut as fbSignOut } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { getFirebase } from '../services/firebase';

export interface AdminState {
  state: 'loading' | 'signed-out' | 'checking' | 'denied' | 'admin';
  error: string | null;
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/invalid-email': 'That email doesn’t look right.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
  'auth/network-request-failed': 'No connection. Check the Wi-Fi and try again.',
};

/** Email/password sign-in; admin rights come only from the custom claim (and the rules enforce it). */
export function useAdmin() {
  const [s, setS] = useState<AdminState>({ state: 'loading', error: null });

  useEffect(() => {
    const { auth } = getFirebase();
    return onAuthStateChanged(auth, (user) => {
      if (!user || user.isAnonymous) {
        setS((p) => ({ state: 'signed-out', error: p.error }));
        return;
      }
      setS({ state: 'checking', error: null });
      user.getIdTokenResult(true).then(
        (t) => setS({ state: t.claims.admin === true ? 'admin' : 'denied', error: null }),
        () => setS({ state: 'signed-out', error: 'Couldn’t check your access. Try again.' }),
      );
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setS({ state: 'checking', error: null });
    try {
      await signInWithEmailAndPassword(getFirebase().auth, email.trim(), password);
    } catch (e) {
      setS({ state: 'signed-out', error: MESSAGES[(e as { code?: string }).code ?? ''] ?? 'Sign-in failed. Try again.' });
    }
  }, []);

  const signOut = useCallback(async () => {
    await fbSignOut(getFirebase().auth);
  }, []);

  return { ...s, signIn, signOut };
}
