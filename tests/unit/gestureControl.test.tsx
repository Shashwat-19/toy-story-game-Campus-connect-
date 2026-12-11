// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
const settle = () => act(async () => new Promise((r) => setTimeout(r, 0)));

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

  it('falls back to tapping when hand tracking cannot load', async () => {
    openCamera.mockResolvedValue(stream);
    loadHandLandmarker.mockRejectedValue(new Error('no wasm'));
    render(<GestureControl onPick={vi.fn()} onPending={vi.fn()} onClose={vi.fn()} />);
    await settle();
    expect(screen.getByRole('status').textContent).toMatch(/tap the answers instead/i);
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
