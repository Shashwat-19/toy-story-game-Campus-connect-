// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CardData } from '../../src/services/cardGenerator';
import { CAMERA_MESSAGES, CameraError } from '../../src/vision/camera';

const openCamera = vi.fn();
const stopStream = vi.fn();
vi.mock('../../src/vision/camera', async (orig) => ({
  ...(await orig<typeof import('../../src/vision/camera')>()),
  openCamera: () => openCamera(),
  stopStream: (s: unknown) => stopStream(s),
}));
const loadFaceLandmarker = vi.fn();
vi.mock('../../src/vision/mediapipe', () => ({
  loadFaceLandmarker: () => loadFaceLandmarker(),
}));
const captureSelfie = vi.fn();
vi.mock('../../src/vision/compose', async (orig) => ({
  ...(await orig<typeof import('../../src/vision/compose')>()),
  captureSelfie: (...a: unknown[]) => captureSelfie(...a),
}));

const { default: SelfieBooth } = await import('../../src/components/SelfieBooth');

const data: CardData = { cardId: 'abcdefghij', displayName: 'Asha', characterId: 'teddy', cardTheme: 'classic', rarity: 'common', eventName: 'Fest', eventYear: 2027 };
const stream = { getTracks: () => [] } as unknown as MediaStream;

async function settle(ms = 0) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
/** Pretend the camera is delivering frames: jsdom videos never do, and its animation-frame timer doesn't tick here. */
function liveVideo() {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => window.setTimeout(() => cb(performance.now()), 16));
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => window.clearTimeout(id));
  vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(640);
  vi.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(480);
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4);
}
/** A face mesh centred in frame (only the points faceAnchor reads matter). */
function faceMesh() {
  const pts = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  Object.assign(pts, { 10: { x: 0.5, y: 0.3 }, 152: { x: 0.5, y: 0.7 }, 234: { x: 0.35, y: 0.5 }, 454: { x: 0.65, y: 0.5 }, 33: { x: 0.4, y: 0.45 }, 263: { x: 0.6, y: 0.45 } });
  return pts;
}

beforeEach(() => {
  openCamera.mockReset();
  stopStream.mockReset();
  captureSelfie.mockReset();
  captureSelfie.mockImplementation(() => document.createElement('canvas'));
  loadFaceLandmarker.mockReset();
  loadFaceLandmarker.mockRejectedValue(new Error('no tracker here'));
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
});
afterEach(() => vi.restoreAllMocks());

describe('SelfieBooth', () => {
  it('explains a blocked camera and offers to try again', async () => {
    openCamera.mockRejectedValueOnce(new CameraError('denied')).mockResolvedValueOnce(stream);
    render(<SelfieBooth data={data} onClose={() => undefined} />);
    await settle();
    expect(screen.getByRole('alert').textContent).toBe(CAMERA_MESSAGES.denied);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await settle();
    expect(openCamera).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: /snap/i })).toBeTruthy();
  });

  it('works without face tracking: the accessory stays put and the button takes the photo', async () => {
    openCamera.mockResolvedValue(stream);
    render(<SelfieBooth data={data} onClose={() => undefined} />);
    await settle();
    expect(screen.getByText(/stays on this phone/i)).toBeTruthy();
    expect(screen.getByText(/tap snap/i)).toBeTruthy();
    expect(screen.getByText(/teddy ears/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /snap/i }));
    await settle();
    expect(captureSelfie).toHaveBeenCalledTimes(1);
    expect(stopStream).toHaveBeenCalledWith(stream); // camera off as soon as the photo is taken
    expect(screen.getByRole('button', { name: /download photo card/i })).toBeTruthy();
  });

  it('says so when the photo could not be taken, and keeps the camera running', async () => {
    openCamera.mockResolvedValue(stream);
    captureSelfie.mockReturnValue(null);
    render(<SelfieBooth data={data} onClose={() => undefined} />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /snap/i }));
    await settle();
    expect(screen.getByRole('status').textContent).toMatch(/couldn’t take the photo/i);
    expect(stopStream).not.toHaveBeenCalled();
  });

  it('retake turns the camera back on', async () => {
    openCamera.mockResolvedValue(stream);
    render(<SelfieBooth data={data} onClose={() => undefined} />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /snap/i }));
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /retake/i }));
    await settle();
    expect(openCamera).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: /snap/i })).toBeTruthy();
  });

  it('falls back to the button if face tracking crashes mid-way', async () => {
    liveVideo();
    openCamera.mockResolvedValue(stream);
    loadFaceLandmarker.mockResolvedValue({ detectForVideo: () => { throw new Error('WebGL context lost'); } });
    render(<SelfieBooth data={data} onClose={() => undefined} />);
    await settle(); // React applies 'live' when this act() ends…
    await settle(120); // …then the tracking loop runs
    expect(screen.getByTestId('selfie-status').textContent).toMatch(/tap snap/i);
    fireEvent.click(screen.getByRole('button', { name: /snap/i }));
    await settle();
    expect(screen.getByRole('button', { name: /download photo card/i })).toBeTruthy();
  });

  it('keeps the camera video rendered (iOS only plays videos that are on the page)', async () => {
    openCamera.mockResolvedValue(stream);
    render(<SelfieBooth data={data} onClose={() => undefined} />);
    await settle();
    const video = document.querySelector('video')!;
    expect(video.className).not.toMatch(/\bhidden\b/);
    expect(video.className).toMatch(/opacity-0/);
  });

  it('a smile takes the photo, and Retake starts with an empty smile meter', async () => {
    liveVideo();
    let smiling = 0.95;
    openCamera.mockResolvedValue(stream);
    loadFaceLandmarker.mockResolvedValue({
      detectForVideo: () => ({ faceLandmarks: [faceMesh()], faceBlendshapes: [{ categories: [{ categoryName: 'mouthSmileLeft', score: smiling }, { categoryName: 'mouthSmileRight', score: smiling }] }] }),
    });
    render(<SelfieBooth data={data} onClose={() => undefined} />);
    await settle();
    await settle(1200);
    expect(screen.getByRole('button', { name: /download photo card/i })).toBeTruthy();
    smiling = 0;
    fireEvent.click(screen.getByRole('button', { name: /retake/i }));
    await settle();
    await settle(150);
    expect(screen.getByTestId('selfie-status').textContent).toMatch(/smile to snap/i);
    expect(screen.getByTestId('smile-meter').style.width).toBe('0%');
  });

  it('does not leak a camera stream when React mounts twice in development', async () => {
    const a = { getTracks: () => [] } as unknown as MediaStream;
    const b = { getTracks: () => [] } as unknown as MediaStream;
    openCamera.mockResolvedValueOnce(a).mockResolvedValueOnce(b);
    const { unmount } = render(
      <StrictMode>
        <SelfieBooth data={data} onClose={() => undefined} />
      </StrictMode>,
    );
    await settle();
    unmount();
    expect(stopStream).toHaveBeenCalledWith(a);
    expect(stopStream).toHaveBeenCalledWith(b);
  });

  it('closes on Escape and on the close button, and stops the camera when it goes away', async () => {
    openCamera.mockResolvedValue(stream);
    const onClose = vi.fn();
    const { unmount } = render(<SelfieBooth data={data} onClose={onClose} />);
    await settle();
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
    unmount();
    expect(stopStream).toHaveBeenCalledWith(stream);
  });
});
