import { describe, expect, it } from 'vitest';
import { tiltFromOrientation, tiltFromPointer } from '../../src/utils/tilt';

const rect = { left: 100, top: 200, width: 400, height: 500 };

describe('tiltFromPointer', () => {
  it('is flat with the glare centred when the pointer is in the middle', () => {
    expect(tiltFromPointer(300, 450, rect, 12)).toEqual({ rx: 0, ry: 0, gx: 50, gy: 50 });
  });

  it('presses the edge under the pointer in, up to the maximum angle', () => {
    const right = tiltFromPointer(500, 450, rect, 12);
    expect(right.ry).toBeCloseTo(12);
    expect(right.rx).toBeCloseTo(0);
    expect(right.gx).toBeCloseTo(100);
    const top = tiltFromPointer(300, 200, rect, 12);
    expect(top.rx).toBeCloseTo(12);
    expect(top.gy).toBeCloseTo(0);
  });

  it('clamps pointers outside the card to the maximum angle', () => {
    const far = tiltFromPointer(-5000, 9000, rect, 10);
    expect(far.ry).toBeCloseTo(-10);
    expect(far.rx).toBeCloseTo(-10);
    expect(far.gx).toBe(0);
    expect(far.gy).toBe(100);
  });

  it('stays flat for a zero-sized element instead of returning NaN', () => {
    expect(tiltFromPointer(10, 10, { left: 0, top: 0, width: 0, height: 0 }, 12)).toEqual({ rx: 0, ry: 0, gx: 50, gy: 50 });
  });
});

describe('tiltFromOrientation', () => {
  it('is flat when the phone is held at the resting angle', () => {
    expect(tiltFromOrientation(45, 0, 12)).toEqual({ rx: 0, ry: 0, gx: 50, gy: 50 });
  });

  it('tilts with the phone and clamps at the maximum', () => {
    const t = tiltFromOrientation(45, 15, 12);
    expect(t.ry).toBeCloseTo(6);
    expect(t.gx).toBeCloseTo(75);
    expect(tiltFromOrientation(45, 90, 12).ry).toBeCloseTo(12);
    expect(tiltFromOrientation(-80, 0, 12).rx).toBeCloseTo(12);
  });

  it('treats missing sensor readings as flat', () => {
    expect(tiltFromOrientation(null, null, 12)).toEqual({ rx: 0, ry: 0, gx: 50, gy: 50 });
  });
});
