import { describe, expect, it } from 'vitest';
import { CHARACTERS, type CharacterId } from '../../src/data/characters';
import { QUESTIONS } from '../../src/data/questions';
import { SCORING_CONFIG, type ScoringConfig } from '../../src/data/scoringConfig';
import { score, validateConfig, ScoringConfigError, type AnswerKey, type Answers } from '../../src/services/scoringEngine';

const KEYS: AnswerKey[] = ['A', 'B', 'C', 'D'];
const ALL: Answers[] = KEYS.flatMap((a) => KEYS.flatMap((b) => KEYS.map((c) => [a, b, c] as Answers)));

describe('questions', () => {
  it('keeps the brief wording', () => {
    expect(QUESTIONS.map((q) => q.text)).toEqual([
      'Your team is facing an unexpected challenge. What do you do?',
      'Choose your ideal adventure.',
      'What describes you best?',
    ]);
    expect(QUESTIONS[0]!.options.map((o) => o.label)).toEqual([
      'Take charge and organise everyone',
      'Explore an unconventional solution',
      'Jump straight into action',
      'Think through every possibility',
    ]);
    expect(QUESTIONS[1]!.options.map((o) => o.label)).toEqual([
      'Leading a mission',
      'Exploring outer space',
      'Going on a spontaneous road trip',
      'Solving a mysterious puzzle',
    ]);
    expect(QUESTIONS[2]!.options.map((o) => o.label)).toEqual([
      'Loyal and dependable',
      'Bold and independent',
      'Curious and imaginative',
      'Calm, logical and thoughtful',
    ]);
  });
});

describe('score: distribution over all 64 answer combinations', () => {
  const dist = Object.fromEntries(CHARACTERS.map((c) => [c.id, 0])) as Record<CharacterId, number>;
  for (const a of ALL) dist[score(a).characterId] += 1;

  it('prints the distribution table', () => {
    console.table(CHARACTERS.map((c) => ({ character: c.name, wins: dist[c.id] })));
    expect(Object.values(dist).reduce((s, n) => s + n, 0)).toBe(64);
  });

  it.each(CHARACTERS.map((c) => c.id))('%s wins between 5 and 11 combinations', (id) => {
    expect(dist[id]).toBeGreaterThanOrEqual(5);
    expect(dist[id]).toBeLessThanOrEqual(11);
  });
});

describe('score: tie-break', () => {
  it('is exercised by at least one combination and is stable on repeat', () => {
    const tied = ALL.filter((a) => score(a).tieBroken);
    expect(tied.length).toBeGreaterThan(0);
    for (const a of tied) {
      const first = score(a).characterId;
      for (let i = 0; i < 100; i++) expect(score(a).characterId).toBe(first);
    }
  });

  const flat = (q3: Partial<Record<CharacterId, number>>, q1: Partial<Record<CharacterId, number>>, q2: Partial<Record<CharacterId, number>> = {}): ScoringConfig => {
    const fill = (w: Partial<Record<CharacterId, number>>) => ({ A: w, B: w, C: w, D: w });
    return { multipliers: [1, 1, 1.5], weights: { q1: fill(q1), q2: fill(q2), q3: fill(q3) } };
  };

  it('prefers the higher Q3 contribution first', () => {
    // kite total = 3 + 1.5*2 = 6 ; teddy total = 0 + 1.5*4 = 6 → teddy has more from Q3
    const cfg = flat({ kite: 2, teddy: 4 }, { kite: 3 });
    expect(score(['A', 'A', 'A'], cfg)).toMatchObject({ characterId: 'teddy', tieBroken: true });
  });

  it('then prefers the higher Q1 contribution', () => {
    // equal Q3; kite gets its points from Q1, teddy from Q2
    const cfg = flat({ kite: 2, teddy: 2 }, { kite: 3 }, { teddy: 3 });
    expect(score(['A', 'A', 'A'], cfg)).toMatchObject({ characterId: 'kite', tieBroken: true });
  });

  it('finally falls back to roster order', () => {
    const cfg = flat({ teddy: 2, kite: 2 }, { teddy: 1, kite: 1 });
    expect(score(['A', 'A', 'A'], cfg)).toMatchObject({ characterId: 'kite', tieBroken: true });
  });

  it('reports tieBroken false for a clear winner', () => {
    expect(score(['A', 'A', 'A']).tieBroken).toBe(false);
  });
});

describe('score: input validation', () => {
  it.each([
    ['null', null],
    ['too short', ['A', 'B']],
    ['too long', ['A', 'B', 'C', 'D']],
    ['bad key', ['A', 'B', 'E']],
    ['lower-case key', ['a', 'b', 'c']],
  ])('throws for %s', (_label, input) => {
    expect(() => score(input as unknown as Answers)).toThrow(RangeError);
  });

  it('returns a score for every character', () => {
    const r = score(['B', 'B', 'B']);
    expect(Object.keys(r.scores).sort()).toEqual(CHARACTERS.map((c) => c.id).sort());
  });
});

describe('validateConfig', () => {
  const clone = (): ScoringConfig => JSON.parse(JSON.stringify(SCORING_CONFIG));

  it('accepts the shipped config', () => {
    expect(() => validateConfig(SCORING_CONFIG, CHARACTERS)).not.toThrow();
  });
  it('rejects a missing answer', () => {
    const c = clone();
    delete (c.weights.q2 as Partial<typeof c.weights.q2>).C;
    expect(() => validateConfig(c, CHARACTERS)).toThrow(ScoringConfigError);
  });
  it('rejects an answer with no weights', () => {
    const c = clone();
    c.weights.q1.A = {};
    expect(() => validateConfig(c, CHARACTERS)).toThrow(/q1.A/);
  });
  it('rejects an unknown character id', () => {
    const c = clone();
    (c.weights.q3.B as Record<string, number>)['robot'] = 2;
    expect(() => validateConfig(c, CHARACTERS)).toThrow(/robot/);
  });
  it('rejects a negative or non-finite weight', () => {
    const c = clone();
    c.weights.q1.D = { teddy: -1 };
    expect(() => validateConfig(c, CHARACTERS)).toThrow(ScoringConfigError);
    c.weights.q1.D = { teddy: Number.NaN };
    expect(() => validateConfig(c, CHARACTERS)).toThrow(ScoringConfigError);
  });
  it('rejects a character no answer can ever give points to', () => {
    const c = clone();
    for (const q of ['q1', 'q2', 'q3'] as const)
      for (const k of KEYS) delete (c.weights[q][k] as Record<string, number>)['kite'];
    expect(() => validateConfig(c, CHARACTERS)).toThrow(/kite/);
  });
});
