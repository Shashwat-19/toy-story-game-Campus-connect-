/**
 * Camera access with friendly failures. Frames are only ever read on this device: nothing from
 * the camera is uploaded or stored (the brief allows a display name and nothing else).
 */
export type CameraErrorKind = 'denied' | 'nocamera' | 'busy' | 'insecure' | 'unsupported' | 'unknown';

export const CAMERA_MESSAGES: Record<CameraErrorKind, string> = {
  denied: 'Camera access was blocked. Allow the camera for this site in your browser settings, then try again.',
  nocamera: 'We couldn’t find a camera on this device.',
  busy: 'The camera is busy in another app. Close it and try again.',
  insecure: 'The camera only works on the secure (https) version of this page.',
  unsupported: 'This browser can’t use the camera. Try Chrome or Safari.',
  unknown: 'The camera didn’t start. Please try again.',
};

export class CameraError extends Error {
  constructor(readonly kind: CameraErrorKind) {
    super(CAMERA_MESSAGES[kind]);
    this.name = 'CameraError';
  }
}

export function cameraErrorKind(e: unknown): CameraErrorKind {
  const name = e instanceof Error ? e.name : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
    case 'PermissionDeniedError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
    case 'DevicesNotFoundError':
      return 'nocamera';
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'busy';
    default:
      return 'unknown';
  }
}

export function cameraSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function';
}

/** Opens the front camera (selfie side), portrait-friendly, no microphone. */
export async function openCamera(): Promise<MediaStream> {
  if (typeof window !== 'undefined' && window.isSecureContext === false) throw new CameraError('insecure');
  if (!cameraSupported()) throw new CameraError('unsupported');
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 1280 } },
    });
  } catch (e) {
    throw new CameraError(cameraErrorKind(e));
  }
}

export function stopStream(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((t) => t.stop());
}
