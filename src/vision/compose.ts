/**
 * Draws one toy-selfie frame: the mirrored 4:5 centre of the camera image with the toy accessory
 * on the player's head. The live preview and the captured photo use this same function, so the
 * photo is exactly what the player saw.
 */
import { centreCrop, defaultAnchor, placeAccessory, toCrop, type AccessoryGeometry, type FaceAnchor } from './faceAnchor';

export const PHOTO_W = 800;
export const PHOTO_H = 1000;

type VideoLike = Pick<HTMLVideoElement, 'videoWidth' | 'videoHeight'> & CanvasImageSource;

/** `anchor` is in mirrored camera-frame pixels (faceAnchor(..., mirror = true)); null = not tracked. */
export function renderSelfieFrame(
  ctx: CanvasRenderingContext2D,
  video: VideoLike,
  outW: number,
  outH: number,
  accessory: CanvasImageSource | null,
  geometry: AccessoryGeometry,
  anchor: FaceAnchor | null,
): void {
  const crop = centreCrop(video.videoWidth, video.videoHeight);
  ctx.save();
  ctx.translate(outW, 0);
  ctx.scale(-1, 1); // selfie mirror: move your head right, it moves right
  ctx.drawImage(video, crop.x, crop.y, crop.w, crop.h, 0, 0, outW, outH);
  ctx.restore();
  if (!accessory) return; // art still loading: the camera image alone

  // The centre crop is symmetric, so it is the same rectangle in mirrored coordinates.
  const a = anchor ? toCrop(anchor, crop, outW) : defaultAnchor(outW, outH);
  const p = placeAccessory(geometry, a);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.drawImage(accessory, p.ox, p.oy, p.w, p.h);
  ctx.restore();
}

/** Takes the photo at full size. Returns null before the first camera frame or without a 2D canvas. */
export function captureSelfie(
  video: VideoLike,
  accessory: CanvasImageSource | null,
  geometry: AccessoryGeometry,
  anchor: FaceAnchor | null,
): HTMLCanvasElement | null {
  if (!(video.videoWidth > 0 && video.videoHeight > 0)) return null; // camera not delivering frames yet
  const canvas = document.createElement('canvas');
  canvas.width = PHOTO_W;
  canvas.height = PHOTO_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  renderSelfieFrame(ctx, video, PHOTO_W, PHOTO_H, accessory, geometry, anchor);
  return canvas;
}
