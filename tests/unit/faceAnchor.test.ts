import { describe, expect, it } from 'vitest';
import { centreCrop, defaultAnchor, faceAnchor, placeAccessory, smoothAnchor, toCrop, type Pt } from '../../src/vision/faceAnchor';

/** A 478-point face mesh with only the landmarks faceAnchor reads set to meaningful values. */
function mesh(overrides: Record<number, Pt>): Pt[] {
  const pts: Pt[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  const base: Record<number, Pt> = {
    10: { x: 0.5, y: 0.3 }, // forehead top
    152: { x: 0.5, y: 0.7 }, // chin
    234: { x: 0.35, y: 0.5 }, // face side
    454: { x: 0.65, y: 0.5 }, // other side
    33: { x: 0.4, y: 0.45 }, // eye outer corner
    263: { x: 0.6, y: 0.45 }, // other eye outer corner
  };
  for (const [i, p] of Object.entries({ ...base, ...overrides })) pts[Number(i)] = p;
  return pts;
}

describe('faceAnchor', () => {
  it('finds eyes, head top, face width and roll in pixels', () => {
    const a = faceAnchor(mesh({}), 1000, 1000, false)!;
    expect(a.eyes.x).toBeCloseTo(500);
    expect(a.eyes.y).toBeCloseTo(450);
    expect(a.faceWidth).toBeCloseTo(300);
    expect(a.roll).toBeCloseTo(0);
    // head sits above the forehead along the chin→forehead line
    expect(a.head.x).toBeCloseTo(500);
    expect(a.head.y).toBeCloseTo(300 - 400 * 0.18);
  });

  it('mirrors x for the selfie view and flips the roll', () => {
    const tilted = mesh({ 10: { x: 0.45, y: 0.3 }, 33: { x: 0.4, y: 0.4 }, 263: { x: 0.6, y: 0.5 } });
    const raw = faceAnchor(tilted, 1000, 1000, false)!;
    const mir = faceAnchor(tilted, 1000, 1000, true)!;
    expect(raw.roll).toBeCloseTo(Math.atan2(100, 200));
    expect(mir.roll).toBeCloseTo(-Math.atan2(100, 200));
    expect(mir.eyes.x).toBeCloseTo(500);
    expect(mir.head.x).toBeGreaterThan(500); // forehead at 0.45 lands right of centre when mirrored
  });

  it('returns null for a partial mesh', () => {
    expect(faceAnchor(mesh({}).slice(0, 100), 1000, 1000, true)).toBeNull();
    expect(faceAnchor([], 1000, 1000, true)).toBeNull();
  });
});

describe('smoothAnchor', () => {
  it('moves part of the way toward the new reading, and jumps when there is no history', () => {
    const a = defaultAnchor(1000, 1000);
    const b = { ...a, eyes: { x: a.eyes.x + 100, y: a.eyes.y }, faceWidth: a.faceWidth + 50 };
    const s = smoothAnchor(a, b, 0.5);
    expect(s.eyes.x).toBeCloseTo(a.eyes.x + 50);
    expect(s.faceWidth).toBeCloseTo(a.faceWidth + 25);
    expect(smoothAnchor(null, b, 0.5)).toEqual(b);
  });
});

describe('centreCrop / toCrop', () => {
  it('cuts the largest centred 4:5 portrait out of a landscape frame', () => {
    expect(centreCrop(1280, 720)).toEqual({ x: 352, y: 0, w: 576, h: 720 });
  });

  it('cuts the largest centred 4:5 portrait out of a tall frame', () => {
    expect(centreCrop(720, 1280)).toEqual({ x: 0, y: 190, w: 720, h: 900 });
  });

  it('maps an anchor from frame pixels into the output image', () => {
    const crop = { x: 352, y: 0, w: 576, h: 720 };
    const a = { head: { x: 640, y: 100 }, eyes: { x: 640, y: 300 }, faceWidth: 288, roll: 0.1 };
    const out = toCrop(a, crop, 800);
    const k = 800 / 576;
    expect(out.eyes.x).toBeCloseTo((640 - 352) * k);
    expect(out.head.y).toBeCloseTo(100 * k);
    expect(out.faceWidth).toBeCloseTo(288 * k);
    expect(out.roll).toBe(0.1);
  });
});

describe('placeAccessory', () => {
  it('sizes the accessory from the face and puts its attach point on the anchor', () => {
    const anchor = { head: { x: 400, y: 200 }, eyes: { x: 400, y: 420 }, faceWidth: 300, roll: 0.2 };
    const hat = { anchor: 'head' as const, width: 200, height: 220, ax: 100, ay: 210, scale: 1 };
    const p = placeAccessory(hat, anchor);
    expect(p).toMatchObject({ x: 400, y: 200, rotation: 0.2 });
    expect(p.w).toBeCloseTo(300);
    expect(p.h).toBeCloseTo(330);
    expect(p.ox).toBeCloseTo(-150); // attach point offset, scaled
    expect(p.oy).toBeCloseTo(-315);
    const glasses = { anchor: 'eyes' as const, width: 300, height: 120, ax: 150, ay: 60, scale: 1.2 };
    expect(placeAccessory(glasses, anchor)).toMatchObject({ x: 400, y: 420 });
  });
});
