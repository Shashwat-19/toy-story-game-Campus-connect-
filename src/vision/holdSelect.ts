/**
 * Turns a stream of finger counts into deliberate answers: hold the same count for `holdMs` to
 * pick. After a pick, that same gesture is ignored until the hand drops or the count changes, so
 * one held gesture can't answer two questions in a row. Short tracking dropouts (< graceMs) don't
 * reset the hold.
 */
import type { AnswerKey } from '../data/questions';
import { answerForCount } from './fingers';

export interface HoldState {
  candidate: AnswerKey | null;
  progress: number;
  fire: AnswerKey | null;
}

export interface HoldSelect {
  update(count: number | null, now: number): HoldState;
}

const NONE: HoldState = { candidate: null, progress: 0, fire: null };

export function createHoldSelect({ holdMs = 900, graceMs = 250 } = {}): HoldSelect {
  let candidate: AnswerKey | null = null;
  let since = 0;
  let blocked: AnswerKey | null = null;
  let lostSince: number | null = null;
  const progressAt = (now: number) => Math.min(1, (now - since) / holdMs);

  return {
    update(count, now) {
      const key = count == null ? null : answerForCount(count);
      if (!key) {
        lostSince ??= now;
        if (now - lostSince < graceMs) return candidate ? { candidate, progress: progressAt(now), fire: null } : { ...NONE };
        candidate = null;
        blocked = null; // hand really gone: the next gesture is a new answer
        return { ...NONE };
      }
      lostSince = null;
      if (key === blocked) return { ...NONE };
      blocked = null;
      if (key !== candidate) {
        candidate = key;
        since = now;
        return { candidate, progress: 0, fire: null };
      }
      const progress = progressAt(now);
      if (progress >= 1) {
        blocked = key;
        candidate = null;
        return { candidate: key, progress: 1, fire: key };
      }
      return { candidate, progress, fire: null };
    },
  };
}
