import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getCharacter } from '../data/characters';
import { canvasToPngBlob, downloadPng, type CardData } from '../services/cardGenerator';
import { copyText, shareCard } from '../utils/share';
import { CameraError, CAMERA_MESSAGES, openCamera, stopStream } from '../vision/camera';
import { captureSelfie, renderSelfieFrame } from '../vision/compose';
import { faceAnchor, smoothAnchor, type FaceAnchor } from '../vision/faceAnchor';
import { loadFaceLandmarker } from '../vision/mediapipe';
import { createSmileTrigger, smileScore } from '../vision/smile';
import { CharacterCard, type CharacterCardHandle } from './CharacterCard';
import { TiltCard } from './TiltCard';
import { accessoryDataUrl, getAccessory } from './Toys/accessories';

type Phase = { kind: 'starting' } | { kind: 'live' } | { kind: 'error'; message: string } | { kind: 'captured'; photo: HTMLCanvasElement };
type Tracker = 'loading' | 'ready' | 'off';

const PREVIEW_W = 480;
const PREVIEW_H = 600;
/** Frames without a face before the accessory goes back to its resting spot. */
const LOST_FACE_FRAMES = 12;

interface Props {
  data: CardData;
  onClose: () => void;
  /** Public card link, for sharing alongside the photo card. */
  shareUrl?: string | null;
}

/**
 * The toy selfie: a live mirrored camera with the player's toy accessory tracking their head.
 * Smile (or tap Snap) to take the photo, which becomes a photo version of their card.
 * Everything happens on this device; the photo is never uploaded or stored.
 */
export default function SelfieBooth({ data, onClose, shareUrl }: Props) {
  const character = getCharacter(data.characterId);
  const accessory = getAccessory(data.characterId);
  const [phase, setPhase] = useState<Phase>({ kind: 'starting' });
  const [tracker, setTracker] = useState<Tracker>('loading');
  const [face, setFace] = useState(false);
  const [smile, setSmile] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  const video = useRef<HTMLVideoElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const accImg = useRef<HTMLImageElement | null>(null);
  const landmarker = useRef<FaceLandmarker | null>(null);
  const anchor = useRef<FaceAnchor | null>(null);
  const lost = useRef(0);
  const trigger = useRef(createSmileTrigger());
  const card = useRef<CharacterCardHandle>(null);
  const mounted = useRef(true);

  const stopCamera = useCallback(() => {
    stopStream(stream.current);
    stream.current = null;
  }, []);

  /** Opens the camera; state changes only in the callbacks, after the camera answers. */
  const begin = useCallback(() => {
    const attach = async (s: MediaStream) => {
      if (!mounted.current) return stopStream(s);
      if (stream.current) stopStream(stream.current); // a second start (React dev double-mount, quick retries) must not leak the first camera
      stream.current = s;
      const v = video.current;
      if (v) {
        v.srcObject = s;
        await Promise.resolve(v.play()).catch(() => undefined);
      }
      setPhase({ kind: 'live' });
    };
    const fail = (e: unknown) =>
      setPhase({ kind: 'error', message: e instanceof CameraError ? e.message : CAMERA_MESSAGES.unknown });
    return openCamera().then(attach, fail);
  }, []);

  /** Try again / Retake. */
  const restart = () => {
    setPhase({ kind: 'starting' });
    setNote(null);
    setSmile(0);
    anchor.current = null;
    lost.current = 0;
    trigger.current.reset();
    void begin();
  };

  // camera, accessory art and face tracker
  useEffect(() => {
    mounted.current = true;
    void begin();
    const img = new Image();
    img.onload = () => (accImg.current = img);
    img.src = accessoryDataUrl(data.characterId);
    loadFaceLandmarker().then(
      (lm) => {
        if (!mounted.current) return;
        landmarker.current = lm;
        setTracker('ready');
      },
      () => mounted.current && setTracker('off'),
    );
    return () => {
      mounted.current = false;
      stopCamera();
    };
  }, [begin, stopCamera, data.characterId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const snap = useCallback(() => {
    const v = video.current;
    const photo = v ? captureSelfie(v, accImg.current, accessory, anchor.current) : null;
    if (!photo) {
      setNote('We couldn’t take the photo. Give the camera a second, then try again.');
      return;
    }
    stopCamera();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 250);
    setPhase({ kind: 'captured', photo });
  }, [accessory, stopCamera]);

  // live loop: track the face, watch for a smile, draw the preview
  useEffect(() => {
    if (phase.kind !== 'live') return;
    let raf = 0;
    let lastSmile = 0;
    const raf$ = window.requestAnimationFrame ?? ((cb: FrameRequestCallback) => window.setTimeout(() => cb(performance.now()), 33));
    const caf$ = window.cancelAnimationFrame ?? window.clearTimeout;
    const tick = () => {
      const v = video.current;
      const lm = landmarker.current;
      if (v && v.videoWidth > 0 && v.readyState >= 2) {
        if (lm) {
          const now = performance.now();
          let result;
          try {
            result = lm.detectForVideo(v, now);
          } catch {
            // tracking died (e.g. GPU context lost): keep the camera, fall back to the fixed accessory + Snap
            landmarker.current = null;
            anchor.current = null;
            setFace(false);
            setTracker('off');
            raf = raf$(tick);
            return;
          }
          const points = result.faceLandmarks[0];
          const next = points ? faceAnchor(points, v.videoWidth, v.videoHeight, true) : null;
          if (next) {
            anchor.current = smoothAnchor(anchor.current, next, 0.55);
            lost.current = 0;
          } else if (++lost.current > LOST_FACE_FRAMES) {
            anchor.current = null;
          }
          setFace(anchor.current !== null);
          const state = trigger.current.update(next ? smileScore(result.faceBlendshapes[0]?.categories) : 0, now);
          if (Math.abs(state.progress - lastSmile) > 0.04 || state.phase === 'fired') {
            lastSmile = state.progress;
            setSmile(state.progress);
          }
          if (state.phase === 'fired') {
            snap();
            return;
          }
        }
        const ctx = preview.current?.getContext('2d');
        if (ctx) renderSelfieFrame(ctx, v, PREVIEW_W, PREVIEW_H, accImg.current, accessory, anchor.current);
      }
      raf = raf$(tick);
    };
    raf = raf$(tick);
    return () => caf$(raf);
  }, [phase.kind, accessory, snap]);

  const filename = `toy-selfie-${data.cardId}.png`;
  const download = async () => {
    const c = card.current?.canvas();
    if (c) await downloadPng(c, filename).catch(() => setNote('Download failed. Try again.'));
  };
  const share = async () => {
    const c = card.current?.canvas();
    const png = c ? await canvasToPngBlob(c).catch(() => null) : null;
    const url = shareUrl ?? window.location.href;
    const outcome = await shareCard({ png, filename, url, title: 'My toy selfie', text: `I’m ${character.name}! Which toy are you?` }).catch(() => null);
    if (outcome === null) await copyText(url).then(() => setNote('Link copied!'), () => setNote('Sharing isn’t available here.'));
    else if (outcome === 'copied') setNote('Link copied!');
  };

  const status =
    tracker === 'loading'
      ? 'Loading the toy mirror…'
      : tracker === 'off'
        ? 'Face tracking isn’t available on this device. Line up your face and tap Snap.'
        : face
          ? 'Smile to snap! 😊'
          : 'Find your face in the frame.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Toy selfie"
      className="fixed inset-0 z-50 overflow-y-auto bg-cream/95 backdrop-blur-sm"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center gap-4 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-8">
        <div className="flex w-full items-center justify-between">
          <h2 className="title-3d text-3xl">Toy selfie</h2>
          <button type="button" className="btn-soft min-h-11 px-4" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* kept mounted (and on the page, not display:none: iOS won't decode hidden videos) */}
        <video ref={video} playsInline muted autoPlay aria-hidden className="pointer-events-none absolute h-px w-px opacity-0" />

        {phase.kind === 'error' && (
          <div className="mt-10 flex flex-col items-center gap-4 text-center">
            <p role="alert" className="max-w-sm font-semibold text-toyred">{phase.message}</p>
            <button type="button" className="btn-toy" onClick={restart}>Try again</button>
          </div>
        )}

        {(phase.kind === 'starting' || phase.kind === 'live') && (
          <>
            <p className="text-center font-display text-lg font-medium">
              You’re wearing the <span className="text-toyred">{accessory.label}</span> of the {character.name}.
            </p>
            <div className="relative w-full max-w-[min(100%,58dvh)] overflow-hidden rounded-[2rem] border-[5px] border-ink bg-ink/10 shadow-[0_8px_0_#5b3a29]">
              <canvas ref={preview} width={PREVIEW_W} height={PREVIEW_H} className="block h-auto w-full" data-testid="selfie-preview" />
              {phase.kind === 'starting' && (
                <p className="absolute inset-0 grid place-items-center font-display text-lg" role="status">Starting the camera…</p>
              )}
              {tracker === 'ready' && face && (
                <div className="absolute inset-x-6 bottom-4 h-3 overflow-hidden rounded-full border-2 border-ink bg-white/80" aria-hidden>
                  <div data-testid="smile-meter" className="h-full bg-sun transition-[width] duration-100" style={{ width: `${Math.round(smile * 100)}%` }} />
                </div>
              )}
              <AnimatePresence>
                {flash && <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 1 }} exit={{ opacity: 0 }} />}
              </AnimatePresence>
            </div>
            <p className="min-h-6 text-center font-semibold" data-testid="selfie-status">{status}</p>
            <button type="button" className="btn-toy w-full max-w-xs" onClick={snap} disabled={phase.kind !== 'live'}>
              <span aria-hidden>📸</span> Snap
            </button>
            <p className="text-center text-sm text-ink/75">🔒 Your photo stays on this phone. It’s never uploaded or saved by us.</p>
          </>
        )}

        {phase.kind === 'captured' && (
          <>
            <TiltCard entrance="flip" className="w-full max-w-[min(100%,56dvh)]">
              <CharacterCard ref={card} data={data} photo={phase.photo} />
            </TiltCard>
            <div className="grid w-full gap-3">
              <button type="button" className="btn-toy w-full" onClick={() => void download()}>Download photo card</button>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className="btn-soft" onClick={() => void share()}>Share</button>
                <button type="button" className="btn-soft" onClick={restart}>Retake</button>
              </div>
              <button type="button" className="btn-soft" onClick={onClose}>Done</button>
            </div>
            <p className="text-center text-sm text-ink/75">🔒 This photo card only exists on this phone. Download it to keep it.</p>
          </>
        )}

        {note && <p role="status" className="text-center font-semibold">{note}</p>}
      </div>
    </div>
  );
}
