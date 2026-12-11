/**
 * Counts raised fingers on a MediaPipe hand (21 landmarks) for gesture answers.
 * A finger is up when its tip is clearly further from the wrist than its middle joint, which works
 * whatever way the hand is turned. The thumb is ignored (it's unreliable side-on), so 1–4 fingers
 * map to answers A–D and an open palm counts as 4.
 */
import type { AnswerKey } from '../data/questions';
import type { Pt } from './faceAnchor';

const WRIST = 0;
/** [pip, tip] for index, middle, ring, pinky. */
const FINGERS: [number, number][] = [
  [6, 8],
  [10, 12],
  [14, 16],
  [18, 20],
];
const EXTENDED_RATIO = 1.2;

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function countFingers(landmarks: readonly Pt[]): number {
  if (landmarks.length < 21) return 0;
  const wrist = landmarks[WRIST]!;
  return FINGERS.filter(([pip, tip]) => dist(wrist, landmarks[tip]!) > dist(wrist, landmarks[pip]!) * EXTENDED_RATIO).length;
}

const KEYS: AnswerKey[] = ['A', 'B', 'C', 'D'];

export function answerForCount(count: number): AnswerKey | null {
  return KEYS[count - 1] ?? null;
}
