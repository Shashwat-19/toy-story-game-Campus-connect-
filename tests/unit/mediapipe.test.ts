import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const VERSION = (JSON.parse(readFileSync('node_modules/@mediapipe/tasks-vision/package.json', 'utf8')) as { version: string }).version;

const forVisionTasks = vi.fn(() => Promise.resolve({ fileset: true }));
const faceCreate = vi.fn();
const handCreate = vi.fn();
vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: { forVisionTasks },
  FaceLandmarker: { createFromOptions: faceCreate },
  HandLandmarker: { createFromOptions: handCreate },
}));

beforeEach(() => {
  vi.resetModules();
  forVisionTasks.mockClear();
  faceCreate.mockReset();
  handCreate.mockReset();
});

describe('vision loaders', () => {
  it('loads self-hosted files, tries the GPU first and caches the result', async () => {
    faceCreate.mockResolvedValue('face');
    const { loadFaceLandmarker } = await import('../../src/vision/mediapipe');
    await expect(loadFaceLandmarker()).resolves.toBe('face');
    await loadFaceLandmarker();
    expect(faceCreate).toHaveBeenCalledTimes(1);
    // versioned folder: a library upgrade can't pair new code with a week-old cached engine
    expect(forVisionTasks).toHaveBeenCalledWith(`/mediapipe/wasm-${VERSION}`);
    const opts = faceCreate.mock.calls[0]![1];
    expect(opts.baseOptions).toMatchObject({ modelAssetPath: '/mediapipe/face_landmarker.task', delegate: 'GPU' });
    expect(opts).toMatchObject({ runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true });
  });

  it('falls back to the CPU when the GPU is unavailable', async () => {
    handCreate.mockRejectedValueOnce(new Error('no webgl')).mockResolvedValueOnce('hand');
    const { loadHandLandmarker } = await import('../../src/vision/mediapipe');
    await expect(loadHandLandmarker()).resolves.toBe('hand');
    expect(handCreate.mock.calls[1]![1].baseOptions.delegate).toBe('CPU');
    expect(handCreate.mock.calls[1]![1]).toMatchObject({ runningMode: 'VIDEO', numHands: 1 });
  });

  it('forgets a failed load so the player can try again', async () => {
    faceCreate.mockRejectedValue(new Error('offline'));
    const { loadFaceLandmarker } = await import('../../src/vision/mediapipe');
    await expect(loadFaceLandmarker()).rejects.toThrow();
    faceCreate.mockReset();
    faceCreate.mockResolvedValue('face');
    await expect(loadFaceLandmarker()).resolves.toBe('face');
  });
});
