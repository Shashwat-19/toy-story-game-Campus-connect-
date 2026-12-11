import { describe, expect, it } from 'vitest';
import { createSmileTrigger, smileScore } from '../../src/vision/smile';

const cats = (l: number, r: number) => [
  { categoryName: 'mouthSmileLeft', score: l },
  { categoryName: 'mouthSmileRight', score: r },
  { categoryName: 'jawOpen', score: 0.9 },
];

describe('smileScore', () => {
  it('averages the two smile blendshapes', () => {
    expect(smileScore(cats(0.8, 0.6))).toBeCloseTo(0.7);
  });
  it('is 0 when blendshapes are missing', () => {
    expect(smileScore(undefined)).toBe(0);
    expect(smileScore([])).toBe(0);
  });
});

describe('createSmileTrigger', () => {
  it('fires once a smile is held for the hold time, then stays fired', () => {
    const t = createSmileTrigger({ threshold: 0.5, holdMs: 600 });
    expect(t.update(0.2, 0)).toEqual({ phase: 'waiting', progress: 0 });
    expect(t.update(0.7, 100)).toEqual({ phase: 'holding', progress: 0 });
    expect(t.update(0.7, 400).progress).toBeCloseTo(0.5);
    expect(t.update(0.7, 700)).toEqual({ phase: 'fired', progress: 1 });
    expect(t.update(0, 800).phase).toBe('fired');
  });

  it('starts over when the smile drops clearly, but tolerates a small flicker', () => {
    const t = createSmileTrigger({ threshold: 0.5, holdMs: 600 });
    t.update(0.7, 0);
    expect(t.update(0.45, 300).phase).toBe('holding'); // just under the threshold: keep going
    expect(t.update(0.1, 350)).toEqual({ phase: 'waiting', progress: 0 });
    t.update(0.7, 400);
    expect(t.update(0.7, 900).phase).toBe('holding');
  });

  it('can be reset for a retake', () => {
    const t = createSmileTrigger({ threshold: 0.5, holdMs: 100 });
    t.update(0.9, 0);
    t.update(0.9, 200);
    t.reset();
    expect(t.update(0.9, 300)).toEqual({ phase: 'holding', progress: 0 });
  });
});
