/**
 * Lazy, cached loaders for MediaPipe's on-device face and hand trackers. Everything is served from
 * this site (/mediapipe): the engine is emitted by the Vite plugin in vite.config.ts (in a folder
 * named after the library version, __MEDIAPIPE_WASM_DIR__) and the models
 * live in public/mediapipe. This module is only reached through dynamic import(), so none of it
 * is in the participant bundle (scripts/check-bundle.mjs enforces that).
 */
import type { FaceLandmarker, HandLandmarker } from '@mediapipe/tasks-vision';

const BASE = '/mediapipe';
type Delegate = 'GPU' | 'CPU';

let face: Promise<FaceLandmarker> | null = null;
let hand: Promise<HandLandmarker> | null = null;

async function withFallback<T>(create: (delegate: Delegate) => Promise<T>): Promise<T> {
  try {
    return await create('GPU');
  } catch {
    // No WebGL2 / GPU blocked (common on older Androids): the CPU path is slower but works.
    return create('CPU');
  }
}

function cached<T>(get: () => Promise<T> | null, set: (p: Promise<T> | null) => void, make: () => Promise<T>): Promise<T> {
  let p = get();
  if (!p) {
    p = make();
    set(p);
    p.catch(() => set(null));
  }
  return p;
}

export function loadFaceLandmarker(): Promise<FaceLandmarker> {
  return cached(
    () => face,
    (p) => (face = p),
    async () => {
      const mp = await import('@mediapipe/tasks-vision');
      const files = await mp.FilesetResolver.forVisionTasks(__MEDIAPIPE_WASM_DIR__);
      return withFallback((delegate) =>
        mp.FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: `${BASE}/face_landmarker.task`, delegate },
          runningMode: 'VIDEO',
          numFaces: 1,
          outputFaceBlendshapes: true,
        }),
      );
    },
  );
}

export function loadHandLandmarker(): Promise<HandLandmarker> {
  return cached(
    () => hand,
    (p) => (hand = p),
    async () => {
      const mp = await import('@mediapipe/tasks-vision');
      const files = await mp.FilesetResolver.forVisionTasks(__MEDIAPIPE_WASM_DIR__);
      return withFallback((delegate) =>
        mp.HandLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: `${BASE}/hand_landmarker.task`, delegate },
          runningMode: 'VIDEO',
          numHands: 1,
        }),
      );
    },
  );
}
