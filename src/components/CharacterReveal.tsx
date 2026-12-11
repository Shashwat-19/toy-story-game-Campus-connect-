import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { REVEAL_MS } from '../config/timing';
import type { Character } from '../data/characters';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { useTilt } from '../hooks/useTilt';
import { Confetti } from './Confetti';
import { Toy } from './Toys/Toy';

/** Delays (s) for each beat of the reveal; the last beat ends at REVEAL_MS. */
const BEATS = { name: 0.8, title: 1.15, desc: 1.45, traits: 1.75 };

export function CharacterReveal({ character, onContinue }: { character: Character; onContinue: () => void }) {
  const reduce = useReducedMotionPref();
  const [done, setDone] = useState(false);
  const tilt = useTilt(22);

  useEffect(() => {
    if (done) return;
    const t = window.setTimeout(() => setDone(true), REVEAL_MS);
    return () => window.clearTimeout(t);
  }, [done]);

  // When skipped (or done), everything shows immediately with no delays.
  const beat = (delay: number) =>
    done || reduce
      ? { initial: false as const, animate: { opacity: 1, y: 0 } }
      : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.35 } };

  return (
    <div
      data-testid="reveal"
      onClick={() => setDone(true)}
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 px-6 py-8 text-center"
    >
      {!reduce && !done && <Confetti />}
      <div className="relative grid place-items-center" style={{ perspective: 900 }} {...(tilt.enabled ? tilt.handlers : {})}>
        <motion.div
          aria-hidden
          className="absolute h-72 w-72 rounded-full"
          style={{ background: `radial-gradient(circle, ${character.accent}55 0%, transparent 65%)` }}
          initial={done || reduce ? false : { scale: 0.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.7 }}
        />
        {/* coin-spin entrance in 3D, then the toy turns to follow the finger */}
        <motion.div style={tilt.enabled ? { rotateX: tilt.rotateX, rotateY: tilt.rotateY } : undefined}>
          <motion.div
            initial={done || reduce ? false : { scale: 0.3, rotateY: -540, y: 60, opacity: 0 }}
            animate={{ scale: 1, rotateY: 0, y: 0, opacity: 1 }}
            transition={{ type: 'spring', bounce: 0.35, duration: 1.1 }}
          >
            <Toy id={character.id} size={200} float={done} />
          </motion.div>
        </motion.div>
      </div>
      <motion.p {...beat(BEATS.name - 0.15)} className="font-display text-lg font-medium text-ink/70">
        You are the…
      </motion.p>
      <motion.h2 {...beat(BEATS.name)} className="title-3d text-5xl">
        {character.name}
      </motion.h2>
      <motion.p {...beat(BEATS.title)} className="font-display text-2xl font-semibold text-ink underline decoration-4 underline-offset-[6px]" style={{ textDecorationColor: character.accent }}>
        {character.title}
      </motion.p>
      <motion.p {...beat(BEATS.desc)} className="max-w-sm text-base text-ink/85">
        {character.description}
      </motion.p>
      <motion.ul {...beat(BEATS.traits)} className="flex flex-wrap justify-center gap-2">
        {character.traits.map((t) => (
          <li key={t} className="rounded-full border-2 border-ink bg-white/80 px-3 py-1 font-display text-sm font-medium">
            {t}
          </li>
        ))}
      </motion.ul>
      <div className="mt-3 min-h-16">
        {done ? (
          <motion.button
            type="button"
            initial={reduce ? false : { scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="btn-toy"
            onClick={(e) => {
              e.stopPropagation();
              onContinue();
            }}
          >
            Make it mine
          </motion.button>
        ) : (
          <p className="pt-4 text-sm text-ink/60">Tap to skip</p>
        )}
      </div>
    </div>
  );
}
