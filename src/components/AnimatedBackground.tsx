import { motion, useReducedMotion } from 'framer-motion';

const CLOUDS = [
  { top: '8%', left: '-10%', w: 180, d: 46 },
  { top: '22%', left: '60%', w: 130, d: 38 },
  { top: '58%', left: '-20%', w: 150, d: 52 },
];
const SPARKLES = [
  { top: '12%', left: '78%' },
  { top: '34%', left: '10%' },
  { top: '46%', left: '88%' },
  { top: '70%', left: '22%' },
];

/** Soft sky gradient with drifting clouds and twinkling sparkles. Decorative only. */
export function AnimatedBackground() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#bfe6fb_0%,#e3f4fd_38%,#fff6e5_72%,#f6e4c8_100%)]" />
      {CLOUDS.map((c, i) => (
        <motion.div
          key={i}
          className="absolute h-14 rounded-full bg-white/80 blur-[1px]"
          style={{ top: c.top, left: c.left, width: c.w }}
          animate={reduce ? undefined : { x: ['0vw', '120vw'] }}
          transition={{ duration: c.d, repeat: Infinity, ease: 'linear', delay: -i * 12 }}
        />
      ))}
      {SPARKLES.map((s, i) => (
        <motion.svg
          key={i}
          viewBox="0 0 20 20"
          className="absolute h-5 w-5"
          style={{ top: s.top, left: s.left }}
          animate={reduce ? undefined : { scale: [0.7, 1.15, 0.7], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.6 }}
        >
          <path d="M10 0 L12.5 7.5 L20 10 L12.5 12.5 L10 20 L7.5 12.5 L0 10 L7.5 7.5 Z" fill="#ffd24a" />
        </motion.svg>
      ))}
    </div>
  );
}
