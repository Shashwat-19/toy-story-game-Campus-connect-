/**
 * Every non-interactive delay in the participant flow lives here, so the
 * 6-second animation budget can be checked by a test.
 */

/** Page-to-page transition (home → q1 → q2 → q3 → reveal → customise → card). */
export const SCREEN_TRANSITION_MS = 300;
/** Delay between tapping an answer and moving to the next screen. Must be ≤ 400 ms. */
export const ANSWER_ADVANCE_MS = 350;
/** Length of the character reveal animation (skippable with a tap). */
export const REVEAL_MS = 2200;
/** Kiosk returns to Home after this much inactivity. */
export const KIOSK_IDLE_MS = 45_000;

export const QUIZ_SCREENS = 3;
export const TRANSITIONS_IN_FLOW = 6;

export function totalNonInteractiveMs(): number {
  return TRANSITIONS_IN_FLOW * SCREEN_TRANSITION_MS + QUIZ_SCREENS * ANSWER_ADVANCE_MS + REVEAL_MS;
}

/** Gallery count queries cost one read each (9 per refresh), so phones refresh rarely. */
export const COUNTS_REFRESH_PHONE_MS = 5 * 60_000;
export const COUNTS_REFRESH_DISPLAY_MS = 60_000;
