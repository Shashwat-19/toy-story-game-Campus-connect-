/**
 * Pure geometry for the toy selfie: where on a face an accessory attaches, how big it is and how
 * it is turned. Works in the pixel space of whatever is being drawn (live preview or photo).
 */
export interface Pt {
  x: number;
  y: number;
}

export interface FaceAnchor {
  /** A point a little above the forehead, where hats and ears sit. */
  head: Pt;
  /** Midway between the eyes, where glasses sit. */
  eyes: Pt;
  /** Cheek to cheek, in pixels. */
  faceWidth: number;
  /** Head tilt in radians (clockwise positive, as drawn). */
  roll: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

// MediaPipe face-mesh landmark indices.
const FOREHEAD = 10;
const CHIN = 152;
const SIDE_A = 234;
const SIDE_B = 454;
const EYE_A = 33;
const EYE_B = 263;
/** How far above the forehead the head anchor sits, as a share of forehead→chin. */
const CROWN = 0.18;

export function faceAnchor(landmarks: readonly Pt[], w: number, h: number, mirror: boolean): FaceAnchor | null {
  const need = [FOREHEAD, CHIN, SIDE_A, SIDE_B, EYE_A, EYE_B];
  if (need.some((i) => !landmarks[i])) return null;
  const px = (i: number): Pt => {
    const p = landmarks[i]!;
    return { x: (mirror ? 1 - p.x : p.x) * w, y: p.y * h };
  };
  const forehead = px(FOREHEAD);
  const chin = px(CHIN);
  const [left, right] = [px(EYE_A), px(EYE_B)].sort((a, b) => a.x - b.x) as [Pt, Pt];
  const a = px(SIDE_A);
  const b = px(SIDE_B);
  return {
    head: { x: forehead.x + (forehead.x - chin.x) * CROWN, y: forehead.y + (forehead.y - chin.y) * CROWN },
    eyes: { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 },
    faceWidth: Math.hypot(b.x - a.x, b.y - a.y),
    roll: Math.atan2(right.y - left.y, right.x - left.x),
  };
}

/** Where the accessory goes when no face is tracked (tracker loading or failed). */
export function defaultAnchor(w: number, h: number): FaceAnchor {
  return { head: { x: w / 2, y: h * 0.2 }, eyes: { x: w / 2, y: h * 0.45 }, faceWidth: w * 0.42, roll: 0 };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Exponential smoothing so the accessory doesn't jitter with every frame. t = share of the new reading. */
export function smoothAnchor(prev: FaceAnchor | null, next: FaceAnchor, t = 0.5): FaceAnchor {
  if (!prev) return next;
  return {
    head: { x: mix(prev.head.x, next.head.x, t), y: mix(prev.head.y, next.head.y, t) },
    eyes: { x: mix(prev.eyes.x, next.eyes.x, t), y: mix(prev.eyes.y, next.eyes.y, t) },
    faceWidth: mix(prev.faceWidth, next.faceWidth, t),
    roll: mix(prev.roll, next.roll, t),
  };
}

/** The largest centred 4:5 portrait inside a camera frame (the card's photo window is 4:5). */
export function centreCrop(vw: number, vh: number): Box {
  const h = Math.min(vh, Math.floor((vw * 5) / 4));
  const w = Math.round((h * 4) / 5);
  return { x: Math.round((vw - w) / 2), y: Math.round((vh - h) / 2), w, h };
}

/** Moves an anchor from frame pixels into an output image of width outW cut from `crop`. */
export function toCrop(a: FaceAnchor, crop: Box, outW: number): FaceAnchor {
  const k = outW / crop.w;
  const map = (p: Pt) => ({ x: (p.x - crop.x) * k, y: (p.y - crop.y) * k });
  return { head: map(a.head), eyes: map(a.eyes), faceWidth: a.faceWidth * k, roll: a.roll };
}

export interface AccessoryGeometry {
  anchor: 'head' | 'eyes';
  /** Artwork size in its own units. */
  width: number;
  height: number;
  /** Attach point in artwork units (e.g. the middle of a hat's brim). */
  ax: number;
  ay: number;
  /** Drawn width as a multiple of the face width. */
  scale: number;
}

export interface Placement {
  /** Anchor point to translate to; rotate by `rotation` there, then draw at (ox, oy) with size w×h. */
  x: number;
  y: number;
  rotation: number;
  ox: number;
  oy: number;
  w: number;
  h: number;
}

export function placeAccessory(acc: AccessoryGeometry, a: FaceAnchor): Placement {
  const k = (a.faceWidth * acc.scale) / acc.width;
  const at = acc.anchor === 'head' ? a.head : a.eyes;
  return { x: at.x, y: at.y, rotation: a.roll, ox: -acc.ax * k, oy: -acc.ay * k, w: acc.width * k, h: acc.height * k };
}
