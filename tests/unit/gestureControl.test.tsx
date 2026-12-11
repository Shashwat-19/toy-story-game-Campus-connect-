// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLAYER_ACTIVITY } from '../../src/hooks/useIdleReset';
import { CAMERA_MESSAGES, CameraError } from '../../src/vision/camera';

const openCamera = vi.fn();
const stopStream = vi.fn();
const loadHandLandmarker = vi.fn();
vi.mock('../../src/vision/camera', async (orig) => ({
  ...(await orig<typeof import('../../src/vision/camera')>()),
  openCamera: () => openCamera(),
  stopStream: (s: unknown) => stopStream(s),
}));
vi.mock('../../src/vision/mediapipe', () => ({ loadHandLandmarker: () => loadHandLandmarker() }));

const { default: GestureControl } = await import('../../src/components/GestureControl');
const stream = { getTracks: () => [] } as unknown as MediaStream;
const settle = (ms = 0) => act(async () => new Promise((r) => setTimeout(r, ms)));

/** Pretend the camera is delivering frames (jsdom videos never do). */
function liveVideo() {
  vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(640);
  vi.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(480);
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4);
}
/** Two raised fingers (index, middle), palm to camera. */
function twoFingers() {
  const pts = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.8 }));
  pts[0] = { x: 0.5, y: 0.9 };
  [5, 9, 13, 17].forEach((m, i) => {
    const x = 0.42 + i * 0.06;
    const up = i < 2;
    pts[m] = { x, y: 0.7 };
    pts[m + 1] = { x, y: 0.6 };
    pts[m + 2] = { x, y: up ? 0.52 : 0.66 };
    pts[m + 3] = { x, y: up ? 0.45 : 0.72 };
  });
  return pts;
}
afterEach(() => vi.restoreAllMocks());

beforeEach(() => {
  openCamera.mockReset();
  stopStream.mockReset();
  loadHandLandmarker.mockReset();
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
});

describe('GestureControl', () => {
  it('explains a blocked camera', async () => {
    openCamera.mockRejectedValue(new CameraError('denied'));
    render(<GestureControl onPick={vi.fn()} onPending={vi.fn()} onClose={vi.fn()} />);
    await settle();
    expect(screen.getByRole('status').textContent).toBe(CAMERA_MESSAGES.denied);
  });

  it('falls back to tapping when hand tracking cannot load, and turns the camera off', async () => {
    openCamera.mockResolvedValue(stream);
    loadHandLandmarker.mockRejectedValue(new Error('no wasm'));
    render(<GestureControl onPick={vi.fn()} onPending={vi.fn()} onClose={vi.fn()} />);
    await settle();
    expect(screen.getByRole('status').textContent).toMatch(/tap the answers instead/i);
    expect(stopStream).toHaveBeenCalledWith(stream);
  });

  it('if tracking crashes mid-game it says so and turns the camera off', async () => {
    liveVideo();
    openCamera.mockResolvedValue(stream);
    loadHandLandmarker.mockResolvedValue({ detectForVideo: () => { throw new Error('WebGL context lost'); } });
    render(<GestureControl onPick={vi.fn()} onPending={vi.fn()} onClose={vi.fn()} />);
    await settle(120);
    expect(screen.getByRole('status').textContent).toMatch(/tap the answers instead/i);
    expect(stopStream).toHaveBeenCalledWith(stream);
  });

  it('tells the kiosk idle timer while a hand is in view, and reports progress in coarse steps', async () => {
    liveVideo();
    openCamera.mockResolvedValue(stream);
    loadHandLandmarker.mockResolvedValue({ detectForVideo: () => ({ landmarks: [twoFingers()] }) });
    const activity = vi.fn();
    window.addEventListener(PLAYER_ACTIVITY, activity);
    const onPending = vi.fn();
    render(<GestureControl onPick={vi.fn()} onPending={onPending} onClose={vi.fn()} />);
    await settle(400);
    window.removeEventListener(PLAYER_ACTIVITY, activity);
    expect(activity).toHaveBeenCalled();
    const progresses = onPending.mock.calls.map(([p]) => p?.progress).filter((p): p is number => typeof p === 'number');
    expect(progresses.length).toBeGreaterThan(0);
    for (const p of progresses) expect(Math.round(p * 10)).toBeCloseTo(p * 10, 6);
  });

  it('is ready once tracking loads, and stops the camera and clears progress when closed', async () => {
    openCamera.mockResolvedValue(stream);
    loadHandLandmarker.mockResolvedValue({ detectForVideo: () => ({ landmarks: [] }) });
    const onPending = vi.fn();
    const { unmount } = render(<GestureControl onPick={vi.fn()} onPending={onPending} onClose={vi.fn()} />);
    await settle();
    expect(screen.getByRole('status').textContent).toMatch(/hold up 1–4 fingers/i);
    unmount();
    expect(stopStream).toHaveBeenCalledWith(stream);
    expect(onPending).toHaveBeenLastCalledWith(null);
  });

  it('stops a camera that opens after the bubble was closed', async () => {
    let resolve!: (s: MediaStream) => void;
    openCamera.mockReturnValue(new Promise((r) => (resolve = r)));
    const { unmount } = render(<GestureControl onPick={vi.fn()} onPending={vi.fn()} onClose={vi.fn()} />);
    unmount();
    resolve(stream);
    await settle();
    expect(stopStream).toHaveBeenCalledWith(stream);
  });
});
