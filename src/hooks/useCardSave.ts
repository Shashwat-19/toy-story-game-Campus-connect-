import { useCallback, useEffect, useRef, useState } from 'react';
import type { SaveErrorKind, SaveInput } from '../services/cardRepository';

/** After this long without a server ack, tell the user we're waiting for the network. */
export const SLOW_SAVE_MS = 8_000;
/** Automatic retry delays for offline/unknown failures; after these, a manual "Try again". */
export const BACKOFF_MS = [2_000, 4_000, 8_000, 16_000] as const;

export type SaveState =
  | { phase: 'idle' }
  | { phase: 'saving'; slow: boolean }
  | { phase: 'confirmed' }
  | { phase: 'error'; kind: SaveErrorKind; message: string; autoRetry: boolean };

type SaveFn = (input: SaveInput) => Promise<'confirmed'>;

const defaultSave: SaveFn = async (input) => (await import('../services/cardRepository')).saveCard(input);

function asSaveError(e: unknown): { kind: SaveErrorKind; message: string; retryInMs?: number } {
  const x = e as { name?: string; kind?: SaveErrorKind; message?: string; retryInMs?: number };
  if (x?.name === 'SaveError' && x.kind) return { kind: x.kind, message: x.message ?? '', retryInMs: x.retryInMs };
  if (e instanceof TypeError && /fetch|import|load/i.test(e.message)) {
    return { kind: 'offline', message: 'You seem to be offline. We’ll keep trying.' };
  }
  console.warn('Card save failed', e);
  return { kind: 'unknown', message: 'We couldn’t save your card. Please try again.' };
}

/**
 * Saves the card once `enabled` is true, retrying with the same card id.
 * The QR must only be shown when state.phase === 'confirmed'.
 */
export function useCardSave(input: SaveInput | null, enabled: boolean, save: SaveFn = defaultSave) {
  const [state, setState] = useState<SaveState>({ phase: 'idle' });
  const timers = useRef<number[]>([]);
  const started = useRef(false);
  const attempt = useRef<(n: number) => void>(() => undefined);
  const latest = useRef({ input, save });
  const stateRef = useRef(state);
  useEffect(() => {
    latest.current = { input, save };
    stateRef.current = state;
  });

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  useEffect(() => {
    attempt.current = (n: number) => {
      const { input: data, save: run } = latest.current;
      if (!data) return;
      clear();
      setState({ phase: 'saving', slow: false });
      later(() => setState((s) => (s.phase === 'saving' ? { phase: 'saving', slow: true } : s)), SLOW_SAVE_MS);
      run(data).then(
        () => {
          clear();
          setState({ phase: 'confirmed' });
        },
        (e: unknown) => {
          clear();
          const err = asSaveError(e);
          if (err.kind === 'rate_limited') {
            setState({ phase: 'saving', slow: false });
            later(() => attempt.current(n), err.retryInMs ?? 10_000);
            return;
          }
          // Offline: keep trying (capped at the last backoff) — the event Wi-Fi usually comes back.
          // Unknown errors: give up after the backoff list and offer a manual retry.
          const delay = err.kind === 'offline' ? (BACKOFF_MS[n] ?? BACKOFF_MS[BACKOFF_MS.length - 1]) : err.kind === 'unknown' ? BACKOFF_MS[n] : undefined;
          const autoRetry = delay !== undefined;
          setState({ phase: 'error', kind: err.kind, message: err.message, autoRetry });
          if (autoRetry) later(() => attempt.current(n + 1), delay);
        },
      );
    };
  });

  useEffect(() => {
    if (!enabled || !input || started.current) return;
    started.current = true;
    attempt.current(0);
  }, [enabled, input]);

  useEffect(() => clear, []);

  // Back online: retry straight away instead of waiting for the next backoff tick.
  useEffect(() => {
    const onOnline = () => {
      const s = stateRef.current;
      if (s.phase === 'error' && (s.kind === 'offline' || s.kind === 'unknown')) attempt.current(0);
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  const retry = useCallback(() => attempt.current(0), []);
  return { state, retry };
}
