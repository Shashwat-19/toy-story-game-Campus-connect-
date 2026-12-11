// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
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
vi.mock('../../src/vision/mediapipe', () => ({
  loadFaceLandmarker: () => Promise.reject(new Error('no tracker here')),
}));
const captureSelfie = vi.fn();
vi.mock('../../src/vision/compose', async (orig) => ({
  ...(await orig<typeof import('../../src/vision/compose')>()),
  captureSelfie: (...a: unknown[]) => captureSelfie(...a),
}));

const { default: SelfieBooth } = await import('../../src/components/SelfieBooth');

const data: CardData = { cardId: 'abcdefghij', displayName: 'Asha', characterId: 'teddy', cardTheme: 'classic', rarity: 'common', eventName: 'Fest', eventYear: 2027 };
const stream = { getTracks: () => [] } as unknown as MediaStream;

async function settle() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

beforeEach(() => {
  openCamera.mockReset();
  stopStream.mockReset();
  captureSelfie.mockReset();
  captureSelfie.mockImplementation(() => document.createElement('canvas'));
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
