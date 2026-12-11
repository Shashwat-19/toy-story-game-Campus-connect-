/** "Smile to snap": reads MediaPipe face blendshapes and fires once a smile is held. */
export interface Category {
  categoryName: string;
  score: number;
}

export function smileScore(categories: readonly Category[] | undefined): number {
  if (!categories?.length) return 0;
  const get = (name: string) => categories.find((c) => c.categoryName === name)?.score ?? 0;
  return (get('mouthSmileLeft') + get('mouthSmileRight')) / 2;
}

export interface SmileState {
  phase: 'waiting' | 'holding' | 'fired';
  /** 0..1 share of the hold completed. */
  progress: number;
}

export interface SmileTrigger {
  update(score: number, now: number): SmileState;
  reset(): void;
}

/**
 * Starts holding at `threshold`, keeps holding down to 80% of it (so a flickering smile doesn't
 * restart the timer), and fires once after `holdMs`. Stays fired until reset (retake).
 */
export function createSmileTrigger({ threshold = 0.55, holdMs = 700 } = {}): SmileTrigger {
  const release = threshold * 0.8;
  let since: number | null = null;
  let fired = false;
  return {
    update(score, now) {
      if (fired) return { phase: 'fired', progress: 1 };
      if (since === null) {
        if (score < threshold) return { phase: 'waiting', progress: 0 };
        since = now;
      } else if (score < release) {
        since = null;
        return { phase: 'waiting', progress: 0 };
      }
      const progress = Math.min(1, (now - since) / holdMs);
      if (progress >= 1) {
        fired = true;
        return { phase: 'fired', progress: 1 };
      }
      return { phase: 'holding', progress };
    },
    reset() {
      since = null;
      fired = false;
    },
  };
}
