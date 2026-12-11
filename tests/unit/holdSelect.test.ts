import { describe, expect, it } from 'vitest';
import { createHoldSelect } from '../../src/vision/holdSelect';

describe('createHoldSelect', () => {
  it('picks an answer once the same finger count is held long enough', () => {
    const h = createHoldSelect({ holdMs: 900, graceMs: 250 });
    expect(h.update(2, 0)).toEqual({ candidate: 'B', progress: 0, fire: null });
    expect(h.update(2, 450).progress).toBeCloseTo(0.5);
    expect(h.update(2, 900)).toEqual({ candidate: 'B', progress: 1, fire: 'B' });
  });

  it('does not answer the next question with the same held gesture', () => {
    const h = createHoldSelect({ holdMs: 900, graceMs: 250 });
    h.update(2, 0);
    h.update(2, 900); // fired B
    expect(h.update(2, 1000)).toEqual({ candidate: null, progress: 0, fire: null });
    expect(h.update(2, 5000).fire).toBeNull();
  });

  it('re-arms when the hand drops, or straight away for a different count', () => {
    const h = createHoldSelect({ holdMs: 900, graceMs: 250 });
    h.update(1, 0);
    h.update(1, 900); // fired A
    expect(h.update(3, 1000)).toEqual({ candidate: 'C', progress: 0, fire: null });
    expect(h.update(3, 1900).fire).toBe('C');
    h.update(null, 2000);
    h.update(null, 2300); // hand gone longer than the grace period
    h.update(3, 2400);
    expect(h.update(3, 3300).fire).toBe('C');
  });

  it('restarts the hold when the count changes mid-way', () => {
    const h = createHoldSelect({ holdMs: 900, graceMs: 250 });
    h.update(2, 0);
    h.update(2, 600);
    expect(h.update(3, 700)).toEqual({ candidate: 'C', progress: 0, fire: null });
  });

  it('rides out a brief tracking dropout but resets after the grace period', () => {
    const h = createHoldSelect({ holdMs: 900, graceMs: 250 });
    h.update(4, 0);
    h.update(null, 300); // one lost frame
    expect(h.update(4, 450).progress).toBeCloseTo(0.5);
    h.update(null, 500);
    expect(h.update(null, 800)).toEqual({ candidate: null, progress: 0, fire: null });
    expect(h.update(4, 850).progress).toBe(0);
  });

  it('treats 0 or 5+ fingers as no answer', () => {
    const h = createHoldSelect({ holdMs: 900, graceMs: 250 });
    expect(h.update(0, 0).candidate).toBeNull();
    expect(h.update(5, 100).candidate).toBeNull();
  });
});
