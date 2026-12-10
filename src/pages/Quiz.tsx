import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { ProgressIndicator } from '../components/ProgressIndicator';
import { QuizQuestion } from '../components/QuizQuestion';
import { ANSWER_ADVANCE_MS, SCREEN_TRANSITION_MS } from '../config/timing';
import { CHARACTER_IDS } from '../data/characters';
import { QUESTIONS, type AnswerKey } from '../data/questions';
import { preloadCardAssets } from '../services/cardGenerator';
import { useSession } from '../hooks/useSession';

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

  const select = (key: AnswerKey) => {
    if (timer.current !== null) return; // already advancing
    s.answer(key);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      s.advance();
    }, ANSWER_ADVANCE_MS);
  };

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
        <span className="w-[76px]" aria-hidden />
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={question.id}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: SCREEN_TRANSITION_MS / 1000 }}
        >
          <QuizQuestion question={question} selected={s.answers[s.qIndex] ?? null} onSelect={select} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
