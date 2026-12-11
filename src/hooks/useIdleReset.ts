import { useEffect, useRef } from 'react';
import { KIOSK_IDLE_MS } from '../config/timing';

/** Fired on window by play that involves no taps (hand-gesture answers), so the kiosk doesn't reset mid-game. */
export const PLAYER_ACTIVITY = 'toy:activity';

const ACTIVITY = ['pointerdown', 'keydown', 'input', 'wheel', PLAYER_ACTIVITY] as const;

/**
 * Calls onReset after KIOSK_IDLE_MS without user activity.
 * enabled: kiosk mode and not already on Home. paused: e.g. while a card is still saving.
 */
export function useIdleReset(enabled: boolean, paused: boolean, onReset: () => void): void {
  const cb = useRef(onReset);
  useEffect(() => {
    cb.current = onReset;
  }, [onReset]);

  useEffect(() => {
    if (!enabled || paused) return;
    let timer = window.setTimeout(() => cb.current(), KIOSK_IDLE_MS);
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => cb.current(), KIOSK_IDLE_MS);
    };
    ACTIVITY.forEach((e) => window.addEventListener(e, restart, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      ACTIVITY.forEach((e) => window.removeEventListener(e, restart));
    };
  }, [enabled, paused]);
}
