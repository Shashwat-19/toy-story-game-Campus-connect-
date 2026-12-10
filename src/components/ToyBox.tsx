import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { useEffect } from 'react';
import type { CharacterId } from '../data/characters';
import { Toy } from './Toys/Toy';

/** Toys peeking out of the box, back row first. depth drives parallax strength. */
/** x, y and w are percentages of the box scene; the box rim sits at y ≈ 42%. */
const PEEKERS: { id: CharacterId; x: number; y: number; w: number; depth: number; rot: number }[] = [
  { id: 'kite', x: 2, y: -9, w: 30, depth: 0.4, rot: -12 },
  { id: 'paper-rocket', x: 70, y: -13, w: 28, depth: 0.5, rot: 10 },
  { id: 'tin-soldier', x: 17, y: 0, w: 28, depth: 0.8, rot: -5 },
  { id: 'teddy', x: 50, y: -2, w: 33, depth: 0.9, rot: 6 },
  { id: 'rubber-duck', x: 34, y: 8, w: 28, depth: 1.1, rot: 0 },
];

function Layer({ px, py, depth, children, className }: { px: MotionValue<number>; py: MotionValue<number>; depth: number; children: React.ReactNode; className?: string }) {
  const x = useTransform(px, (v) => v * 18 * depth);
  const y = useTransform(py, (v) => v * 10 * depth);
  return <motion.div style={{ x, y }} className={className}>{children}</motion.div>;
}

/** Open toy box with toys peeking out; tilts with the pointer for a layered 3D feel. */
export function ToyBox() {
  const reduce = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const px = useSpring(rawX, { stiffness: 60, damping: 14 });
  const py = useSpring(rawY, { stiffness: 60, damping: 14 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth) * 2 - 1);
      rawY.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduce, rawX, rawY]);

  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-[360px]" aria-hidden>
      {/* lid, tilted open behind the toys */}
      <Layer px={px} py={py} depth={0.2} className="absolute inset-x-[4%] top-[27%]">
        <svg viewBox="0 0 300 70" className="w-full">
          <path d="M14 60 L36 8 L264 8 L286 60 Z" fill="#ffd24a" stroke="#5b3a29" strokeWidth="6" strokeLinejoin="round" />
          <path d="M60 22 L240 22" stroke="#e8483b" strokeWidth="8" strokeLinecap="round" />
        </svg>
      </Layer>
      {PEEKERS.map((p, i) => (
        <Layer key={p.id} px={px} py={py} depth={p.depth} className="absolute inset-0">
          <div style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, transform: `rotate(${p.rot}deg)` }} className="absolute">
            <Toy id={p.id} float delay={i * 0.4} />
          </div>
        </Layer>
      ))}
      {/* box front */}
      <Layer px={px} py={py} depth={1.3} className="absolute inset-x-0 bottom-0">
        <svg viewBox="0 0 300 150" className="w-full drop-shadow-[0_18px_18px_rgba(91,58,41,0.25)]">
          <defs>
            <linearGradient id="box-front" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f47a6b" />
              <stop offset="1" stopColor="#c9362b" />
            </linearGradient>
          </defs>
          <rect x="10" y="8" width="280" height="134" rx="22" fill="url(#box-front)" stroke="#5b3a29" strokeWidth="6" />
          <rect x="10" y="58" width="280" height="26" fill="#ffd24a" stroke="#5b3a29" strokeWidth="4" />
          <circle cx="150" cy="71" r="22" fill="#7cc6f2" stroke="#5b3a29" strokeWidth="5" />
          <path d="M150 58 L154 67 L164 68 L157 75 L159 85 L150 80 L141 85 L143 75 L136 68 L146 67 Z" fill="#fff6e5" />
          <path d="M34 30 Q60 20 90 24" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.5" fill="none" />
        </svg>
      </Layer>
    </div>
  );
}
