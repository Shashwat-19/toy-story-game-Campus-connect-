import { describe, expect, it } from 'vitest';
import { answerForCount, countFingers } from '../../src/vision/fingers';
import type { Pt } from '../../src/vision/faceAnchor';

/**
 * A 21-point hand, palm facing the camera, fingers pointing up. Each finger is either straight
 * (tip well above its middle joint) or curled (tip folded back down toward the palm).
 */
function hand(up: [boolean, boolean, boolean, boolean], thumbOut = false): Pt[] {
  const pts: Pt[] = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.8 }));
  pts[0] = { x: 0.5, y: 0.9 }; // wrist
  pts[4] = thumbOut ? { x: 0.3, y: 0.7 } : { x: 0.45, y: 0.75 };
  const xs = [0.42, 0.48, 0.54, 0.6];
  [5, 9, 13, 17].forEach((mcp, i) => {
    const x = xs[i]!;
    pts[mcp] = { x, y: 0.7 };
    pts[mcp + 1] = { x, y: 0.6 }; // pip
    pts[mcp + 2] = up[i] ? { x, y: 0.52 } : { x, y: 0.66 }; // dip
    pts[mcp + 3] = up[i] ? { x, y: 0.45 } : { x, y: 0.72 }; // tip
  });
  return pts;
}

describe('countFingers', () => {
  it('counts straight fingers from index to pinky', () => {
    expect(countFingers(hand([true, false, false, false]))).toBe(1);
    expect(countFingers(hand([true, true, false, false]))).toBe(2);
    expect(countFingers(hand([true, true, true, false]))).toBe(3);
    expect(countFingers(hand([true, true, true, true]))).toBe(4);
    expect(countFingers(hand([false, false, false, false]))).toBe(0);
  });

  it('ignores the thumb, so an open palm still means four', () => {
    expect(countFingers(hand([true, true, true, true], true))).toBe(4);
    expect(countFingers(hand([false, false, false, false], true))).toBe(0);
  });

  it('works with the hand upside down or sideways (distance from the wrist, not screen direction)', () => {
    const flipped = hand([true, true, false, false]).map((p) => ({ x: p.x, y: 1 - p.y }));
    expect(countFingers(flipped)).toBe(2);
    const sideways = hand([true, true, true, false]).map((p) => ({ x: p.y, y: p.x }));
    expect(countFingers(sideways)).toBe(3);
  });

  it('returns 0 for a partial hand', () => {
    expect(countFingers(hand([true, true, true, true]).slice(0, 10))).toBe(0);
  });
});

describe('answerForCount', () => {
  it('maps 1–4 fingers to A–D and anything else to nothing', () => {
    expect([1, 2, 3, 4].map(answerForCount)).toEqual(['A', 'B', 'C', 'D']);
    expect(answerForCount(0)).toBeNull();
    expect(answerForCount(5)).toBeNull();
  });
});
