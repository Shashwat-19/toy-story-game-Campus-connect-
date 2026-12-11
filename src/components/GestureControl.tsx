import type { HandLandmarker } from '@mediapipe/tasks-vision';
import { useEffect, useRef, useState } from 'react';
import type { AnswerKey } from '../data/questions';
import { PLAYER_ACTIVITY } from '../hooks/useIdleReset';
import { CameraError, openCamera, stopStream } from '../vision/camera';
import { countFingers } from '../vision/fingers';
import { createHoldSelect } from '../vision/holdSelect';
import { loadHandLandmarker } from '../vision/mediapipe';

export type GesturePending = { key: AnswerKey; progress: number } | null;

interface Props {
  onPick: (key: AnswerKey) => void;
  onPending: (pending: GesturePending) => void;
  onClose: () => void;
}

type Status = { kind: 'starting' } | { kind: 'loading' } | { kind: 'ready'; fingers: number } | { kind: 'error'; message: string };

/**
 * Small camera bubble for answering with your hand: hold up 1–4 fingers for A–D and keep them
 * there until the ring fills. Runs on-device; frames are never stored or sent anywhere.
 */
export default function GestureControl({ onPick, onPending, onClose }: Props) {
  const [status, setStatus] = useState<Status>({ kind: 'starting' });
  const video = useRef<HTMLVideoElement>(null);
  // keep the latest callbacks without restarting the camera when the parent re-renders
  const cb = useRef({ onPick, onPending });
  useEffect(() => {
    cb.current = { onPick, onPending };
  }, [onPick, onPending]);

  useEffect(() => {
    let alive = true;
    let stream: MediaStream | null = null;
    let tracker: HandLandmarker | null = null;
    let raf = 0;
    let lastFingers = -1;
    let lastPending = '';
    let lastActivity = -Infinity;
    const hold = createHoldSelect();
    const raf$ = window.requestAnimationFrame ?? ((f: FrameRequestCallback) => window.setTimeout(() => f(performance.now()), 50));
    const caf$ = window.cancelAnimationFrame ?? window.clearTimeout;

    const stopCamera = () => {
      caf$(raf);
      stopStream(stream);
      stream = null;
      if (video.current) video.current.srcObject = null;
    };
    const unavailable = (message = 'Hand tracking isn’t available on this device. Tap the answers instead.') => {
      if (!alive) return;
      stopCamera();
      cb.current.onPending(null);
      setStatus({ kind: 'error', message });
    };

    const tick = () => {
      const v = video.current;
      if (alive && tracker && v && v.videoWidth > 0 && v.readyState >= 2) {
        const now = performance.now();
        let hand;
        try {
          hand = tracker.detectForVideo(v, now).landmarks[0];
        } catch {
          // e.g. the GPU context was lost: stop cleanly instead of freezing
          unavailable('Hand tracking stopped working on this device. Tap the answers instead.');
          return;
        }
        const fingers = hand ? countFingers(hand) : null;
        if (hand && now - lastActivity > 1000) {
          lastActivity = now;
          window.dispatchEvent(new Event(PLAYER_ACTIVITY)); // a hand in view counts as play for the kiosk idle timer
        }
        const state = hold.update(fingers, now);
        // tenths are plenty for the progress bar and spare the quiz a re-render every frame
        const pending: GesturePending = state.candidate ? { key: state.candidate, progress: Math.floor(state.progress * 10) / 10 } : null;
        const sig = pending ? `${pending.key}${pending.progress}` : '';
        if (sig !== lastPending) {
          lastPending = sig;
          cb.current.onPending(pending);
        }
        if ((fingers ?? 0) !== lastFingers) {
          lastFingers = fingers ?? 0;
          setStatus({ kind: 'ready', fingers: lastFingers });
        }
        if (state.fire) cb.current.onPick(state.fire);
      }
      if (alive) raf = raf$(tick);
    };

    const fail = (e: unknown) => (e instanceof CameraError ? unavailable(e.message) : unavailable());

    openCamera()
      .then(async (s) => {
        if (!alive) return stopStream(s);
        stream = s;
        const v = video.current;
        if (v) {
          v.srcObject = s;
          await Promise.resolve(v.play()).catch(() => undefined);
        }
        setStatus({ kind: 'loading' });
        tracker = await loadHandLandmarker();
        if (!alive) return;
        setStatus({ kind: 'ready', fingers: 0 });
        raf = raf$(tick);
      })
      .catch(fail);

    return () => {
      stopCamera();
      alive = false;
      cb.current.onPending(null);
    };
  }, []);

  const text =
    status.kind === 'starting'
      ? 'Starting the camera…'
      : status.kind === 'loading'
        ? 'Loading hand tracking…'
        : status.kind === 'error'
          ? status.message
          : status.fingers > 0 && status.fingers < 5
            ? `${status.fingers} finger${status.fingers === 1 ? '' : 's'}: hold still…`
            : 'Hold up 1–4 fingers ✋';

  return (
    <section
      aria-label="Answer with your hand"
      className="fixed right-3 bottom-[max(env(safe-area-inset-bottom),12px)] z-40 flex w-40 flex-col items-center gap-1 rounded-3xl border-[3px] border-ink bg-cream/95 p-2 shadow-[0_6px_0_#5b3a29]"
    >
      <button type="button" onClick={onClose} aria-label="Stop hand answers" className="absolute -top-3 -right-3 grid h-9 w-9 place-items-center rounded-full border-[3px] border-ink bg-white font-bold">
        ✕
      </button>
      <video ref={video} playsInline muted autoPlay className="aspect-[3/4] w-full -scale-x-100 rounded-2xl bg-ink/10 object-cover" />
      <p className="text-center text-xs leading-snug font-semibold" role="status">{text}</p>
    </section>
  );
}
