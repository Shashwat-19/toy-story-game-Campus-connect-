import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { GesturePending } from '../components/GestureControl';
import { ProgressIndicator } from '../components/ProgressIndicator';
import { QuizQuestion } from '../components/QuizQuestion';
import { ANSWER_ADVANCE_MS, SCREEN_TRANSITION_MS } from '../config/timing';
import { CHARACTER_IDS } from '../data/characters';
import { QUESTIONS, type AnswerKey } from '../data/questions';
import { preloadCardAssets } from '../services/cardGenerator';
import { useSession } from '../hooks/useSession';
import { cameraSupported } from '../vision/camera';

// Hand tracking (and MediaPipe) loads only when a player switches it on.
const GestureControl = lazy(() => import('../components/GestureControl'));

export function Quiz() {
  const s = useSession();
  const timer = useRef<number | null>(null);
  const question = QUESTIONS[s.qIndex]!;

  useEffect(() => {
    // Warm every toy and the card fonts so the reveal and card render instantly.
    void preloadCardAssets([...CHARACTER_IDS]);
    // Sign in while the player answers, so saving works even if the Wi-Fi drops later.
    void import('../services/firebase').then((m) => m.ensureAnonUser()).catch(() => undefined);
    // Load the save and QR code now: if the Wi-Fi drops later, lazy chunks can't be fetched.
    void import('../services/cardRepository').catch(() => undefined);
    void import('qrcode').catch(() => undefined);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const { answer, advance } = s;
  const select = useCallback(
    (key: AnswerKey) => {
      if (timer.current !== null) return; // already advancing
      answer(key);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        advance();
      }, ANSWER_ADVANCE_MS);
    },
    [answer, advance],
  );
  const [hands, setHands] = useState(false);
  const [pending, setPending] = useState<GesturePending>(null);
  const stopHands = useCallback(() => {
    setHands(false);
    setPending(null);
  }, []);
  const canUseHands = cameraSupported();

  const back = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    s.back();
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pt-[max(env(safe-area-inset-top),12px)] pb-8">
      <div className="mb-6 grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <button type="button" onClick={back} className="btn-soft min-h-11 px-3 text-base" aria-label="Back">
          ← Back
        </button>
        <ProgressIndicator current={s.qIndex} total={QUESTIONS.length} />
        {canUseHands ? (
          <button
            type="button"
            aria-pressed={hands}
            aria-label="Answer with your hand"
            title="Answer with your hand"
            onClick={() => (hands ? stopHands() : setHands(true))}
            className={`btn-soft min-h-11 w-[76px] px-2 text-2xl ${hands ? 'bg-sun' : ''}`}
          >
            ✋
          </button>
        ) : (
          <span className="w-[76px]" aria-hidden />
        )}
      </div>
      {hands && <p className="-mt-3 mb-3 text-center text-sm font-semibold text-ink/80">Hold up 1–4 fingers to pick an answer. Tapping still works.</p>}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={question.id}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: SCREEN_TRANSITION_MS / 1000 }}
        >
          <QuizQuestion question={question} selected={s.answers[s.qIndex] ?? null} onSelect={select} hands={hands} pending={pending} />
        </motion.div>
      </AnimatePresence>
      {hands && (
        <Suspense fallback={null}>
          <GestureControl onPick={select} onPending={setPending} onClose={stopHands} />
        </Suspense>
      )}
    </div>
  );
}
