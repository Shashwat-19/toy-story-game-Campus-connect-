import type { CharacterId } from './characters';
import type { AnswerKey, QuestionId } from './questions';

export type WeightMap = Partial<Record<CharacterId, number>>;

export interface ScoringConfig {
  /** Per-question multiplier, in q1, q2, q3 order. Q3 is direct self-description, so it counts 1.5×. */
  multipliers: [number, number, number];
  weights: Record<QuestionId, Record<AnswerKey, WeightMap>>;
}

/**
 * Affinities: A → Tin Soldier / Rubber Duck, B → Paper Rocket / Spinning Top,
 * C → Kite / Kaleidoscope, D → Chess Knight / Teddy. The specific answer picks
 * which of the pair leads; a few 1-point cross weights settle mixed answers.
 * Tuned so every character wins exactly 8 of the 64 combinations
 * (tests/unit/scoring.test.ts prints the table). Retune within these
 * affinities; never loosen the 5–11 bounds.
 */
export const SCORING_CONFIG: ScoringConfig = {
  multipliers: [1, 1, 1.5],
  weights: {
    q1: {
      A: { 'tin-soldier': 3, 'rubber-duck': 2 },
      B: { 'paper-rocket': 4, 'spinning-top': 2, 'chess-knight': 1 },
      C: { kite: 3, kaleidoscope: 2, 'rubber-duck': 1 },
      D: { teddy: 4, 'chess-knight': 2, 'paper-rocket': 1 },
    },
    q2: {
      A: { 'tin-soldier': 4, 'rubber-duck': 1 },
      B: { 'paper-rocket': 3, 'spinning-top': 2 },
      C: { kite: 4, kaleidoscope: 1 },
      D: { 'chess-knight': 4, teddy: 3 },
    },
    q3: {
      A: { 'rubber-duck': 3, 'tin-soldier': 2, 'chess-knight': 1 },
      B: { 'spinning-top': 3, 'paper-rocket': 2 },
      C: { kaleidoscope: 3, kite: 2 },
      D: { 'chess-knight': 2, teddy: 2 },
    },
  },
};
