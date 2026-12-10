/**
 * Pure scoring engine: answers → character. No UI imports.
 */
import { CHARACTERS, type Character, type CharacterId } from '../data/characters';
import { ANSWER_KEYS, type AnswerKey, type QuestionId } from '../data/questions';
import { SCORING_CONFIG, type ScoringConfig } from '../data/scoringConfig';

export type { AnswerKey };
export type Answers = [AnswerKey, AnswerKey, AnswerKey];

export interface ScoreResult {
  characterId: CharacterId;
  scores: Record<CharacterId, number>;
  /** True when two or more characters shared the top total. */
  tieBroken: boolean;
}

export class ScoringConfigError extends Error {
  override name = 'ScoringConfigError';
}

const QUESTION_IDS: readonly QuestionId[] = ['q1', 'q2', 'q3'];
const EPS = 1e-9;

export function validateConfig(cfg: ScoringConfig, characters: readonly Character[]): void {
  const known = new Set<string>(characters.map((c) => c.id));
  const reachable = new Set<string>();
  if (cfg.multipliers.length !== 3 || cfg.multipliers.some((m) => !Number.isFinite(m) || m <= 0)) {
    throw new ScoringConfigError('multipliers must be three positive numbers');
  }
  for (const q of QUESTION_IDS) {
    const answers = cfg.weights[q];
    if (!answers) throw new ScoringConfigError(`missing question ${q}`);
    for (const k of ANSWER_KEYS) {
      const w = answers[k];
      if (!w || Object.keys(w).length === 0) throw new ScoringConfigError(`${q}.${k} has no weights`);
      for (const [id, value] of Object.entries(w)) {
        if (!known.has(id)) throw new ScoringConfigError(`${q}.${k} names unknown character "${id}"`);
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
          throw new ScoringConfigError(`${q}.${k} has an invalid weight for "${id}"`);
        }
        if (value > 0) reachable.add(id);
      }
    }
  }
  const unreachable = [...known].filter((id) => !reachable.has(id));
  if (unreachable.length) throw new ScoringConfigError(`no answer gives points to: ${unreachable.join(', ')}`);
}

validateConfig(SCORING_CONFIG, CHARACTERS);

function assertAnswers(answers: unknown): asserts answers is Answers {
  if (
    !Array.isArray(answers) ||
    answers.length !== 3 ||
    !answers.every((a) => (ANSWER_KEYS as readonly unknown[]).includes(a))
  ) {
    throw new RangeError('answers must be three of A, B, C or D');
  }
}

export function score(answers: Answers, cfg: ScoringConfig = SCORING_CONFIG): ScoreResult {
  assertAnswers(answers);
  const contributions = QUESTION_IDS.map((q, i) => {
    const w = cfg.weights[q][answers[i]!];
    const m = cfg.multipliers[i]!;
    return (id: CharacterId) => (w[id] ?? 0) * m;
  });
  const [q1, , q3] = contributions as [(id: CharacterId) => number, unknown, (id: CharacterId) => number];

  const scores = {} as Record<CharacterId, number>;
  for (const c of CHARACTERS) scores[c.id] = contributions.reduce((s, f) => s + f(c.id), 0);

  const top = Math.max(...Object.values(scores));
  // Roster order is the final tie-break, so iterate in roster order and keep the first best.
  const tied = CHARACTERS.filter((c) => Math.abs(scores[c.id] - top) < EPS).map((c) => c.id);
  let best = tied[0]!;
  for (const id of tied.slice(1)) {
    const dq3 = q3(id) - q3(best);
    if (dq3 > EPS || (Math.abs(dq3) < EPS && q1(id) - q1(best) > EPS)) best = id;
  }
  return { characterId: best, scores, tieBroken: tied.length > 1 };
}
