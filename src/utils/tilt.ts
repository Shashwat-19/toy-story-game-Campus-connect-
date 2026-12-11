/**
 * Pure maths for the 3D card tilt. rx/ry are CSS rotateX/rotateY in degrees; gx/gy place the
 * holographic glare as percentages of the card. The edge under the pointer presses in.
 */
export interface Tilt {
  rx: number;
  ry: number;
  gx: number;
  gy: number;
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const FLAT: Tilt = { rx: 0, ry: 0, gx: 50, gy: 50 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// `+ 0` turns -0 into 0 so a flat card compares equal to FLAT.
const tidy = (v: number) => v + 0;

export function tiltFromPointer(x: number, y: number, rect: RectLike, max = 12): Tilt {
  if (!(rect.width > 0 && rect.height > 0)) return { ...FLAT };
  const px = clamp((x - rect.left) / rect.width, 0, 1);
  const py = clamp((y - rect.top) / rect.height, 0, 1);
  return {
    rx: tidy((0.5 - py) * 2 * max),
    ry: tidy((px - 0.5) * 2 * max),
    gx: tidy(px * 100),
    gy: tidy(py * 100),
  };
}

/** Degrees of phone tilt that reach the maximum card angle. */
const SENSOR_RANGE = 30;

/**
 * Device orientation → tilt. beta is front/back (a phone held to read rests near 45°),
 * gamma is left/right. Missing readings (no sensor, permission refused) give a flat card.
 */
export function tiltFromOrientation(beta: number | null, gamma: number | null, max = 12, restBeta = 45): Tilt {
  if (beta == null || gamma == null) return { ...FLAT };
  const ry = clamp((gamma / SENSOR_RANGE) * max, -max, max);
  const rx = clamp((-(beta - restBeta) / SENSOR_RANGE) * max, -max, max);
  return {
    rx: tidy(rx),
    ry: tidy(ry),
    gx: tidy(50 + (ry / max) * 50),
    gy: tidy(50 - (rx / max) * 50),
  };
}
