import { describe, expect, it } from 'vitest';
import * as T from '../../src/config/timing';

describe('timing budget', () => {
  it('keeps all non-interactive animation within 6 s', () => {
    expect(T.totalNonInteractiveMs()).toBeLessThanOrEqual(6000);
  });
  it('auto-advances within 400 ms of a selection', () => {
    expect(T.ANSWER_ADVANCE_MS).toBeLessThanOrEqual(400);
  });
  it('resets the kiosk after 45 s idle', () => {
    expect(T.KIOSK_IDLE_MS).toBe(45_000);
  });
  it('counts every transition, answer delay and the reveal', () => {
    expect(T.totalNonInteractiveMs()).toBe(
      T.TRANSITIONS_IN_FLOW * T.SCREEN_TRANSITION_MS + T.QUIZ_SCREENS * T.ANSWER_ADVANCE_MS + T.REVEAL_MS,
    );
  });
});
