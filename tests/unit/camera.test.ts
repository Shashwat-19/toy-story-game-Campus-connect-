// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CAMERA_MESSAGES, CameraError, cameraErrorKind, openCamera, stopStream } from '../../src/vision/camera';

const domErr = (name: string) => Object.assign(new Error(name), { name });

function setMedia(getUserMedia?: (c: MediaStreamConstraints) => Promise<MediaStream>) {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: getUserMedia ? { getUserMedia } : undefined });
}
function setSecure(secure: boolean) {
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: secure });
}

afterEach(() => {
  setMedia(undefined);
  setSecure(true);
});

describe('cameraErrorKind', () => {
  it('maps browser errors to friendly kinds', () => {
    expect(cameraErrorKind(domErr('NotAllowedError'))).toBe('denied');
    expect(cameraErrorKind(domErr('SecurityError'))).toBe('denied');
    expect(cameraErrorKind(domErr('NotFoundError'))).toBe('nocamera');
    expect(cameraErrorKind(domErr('OverconstrainedError'))).toBe('nocamera');
    expect(cameraErrorKind(domErr('NotReadableError'))).toBe('busy');
    expect(cameraErrorKind(domErr('AbortError'))).toBe('busy');
    expect(cameraErrorKind(new Error('???'))).toBe('unknown');
    expect(cameraErrorKind('nope')).toBe('unknown');
  });

  it('has a message for every kind', () => {
    for (const kind of ['denied', 'nocamera', 'busy', 'insecure', 'unsupported', 'unknown'] as const) {
      expect(CAMERA_MESSAGES[kind].length).toBeGreaterThan(10);
    }
  });
});

describe('openCamera', () => {
  it('asks for the front camera without audio', async () => {
    const stream = { getTracks: () => [] } as unknown as MediaStream;
    const gum = vi.fn((_c: MediaStreamConstraints) => Promise.resolve(stream));
    setSecure(true);
    setMedia(gum);
    await expect(openCamera()).resolves.toBe(stream);
    const c = gum.mock.calls[0]![0]!;
    expect(c.audio).toBe(false);
    expect((c.video as MediaTrackConstraints).facingMode).toBe('user');
  });

  it('refuses on an insecure page before touching the camera', async () => {
    const gum = vi.fn();
    setSecure(false);
    setMedia(gum);
    await expect(openCamera()).rejects.toMatchObject({ kind: 'insecure' });
    expect(gum).not.toHaveBeenCalled();
  });

  it('reports browsers without camera support', async () => {
    setSecure(true);
    setMedia(undefined);
    const err = await openCamera().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CameraError);
    expect((err as CameraError).kind).toBe('unsupported');
  });

  it('turns a refused permission into a "denied" camera error', async () => {
    setSecure(true);
    setMedia(() => Promise.reject(domErr('NotAllowedError')));
    const err = await openCamera().catch((e: unknown) => e);
    expect((err as CameraError).kind).toBe('denied');
  });
});

describe('stopStream', () => {
  it('stops every track and tolerates no stream', () => {
    const stop = vi.fn();
    stopStream({ getTracks: () => [{ stop }, { stop }] } as unknown as MediaStream);
    expect(stop).toHaveBeenCalledTimes(2);
    expect(() => stopStream(null)).not.toThrow();
  });
});
