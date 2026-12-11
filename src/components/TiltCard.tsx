import { motion, useMotionTemplate } from 'framer-motion';
import type { ReactNode } from 'react';
import { useTilt } from '../hooks/useTilt';

interface Props {
  children: ReactNode;
  className?: string;
  /** 'flip': the card starts face down and turns over in 3D. */
  entrance?: 'flip' | 'none';
  /** Maximum tilt in degrees. */
  max?: number;
}

/** Layers behind the face that read as the card's thickness when it tilts. */
const SLAB = [1, 2, 3, 4, 5];
const RADIUS = 'rounded-[5%]';

/**
 * A collectible card you can hold: it tilts toward the finger or with the phone, a holographic
 * sheen follows the light, the edge has thickness, and it can turn over on arrival.
 */
export function TiltCard({ children, className = '', entrance = 'none', max = 12 }: Props) {
  const tilt = useTilt(max);
  const flip = entrance === 'flip' && tilt.enabled;
  const glare = useMotionTemplate`radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.55), rgba(255,255,255,0) 48%), linear-gradient(115deg, rgba(255,255,255,0) 25%, rgba(255,120,200,0.30) 40%, rgba(120,220,255,0.30) 50%, rgba(255,230,120,0.30) 60%, rgba(255,255,255,0) 75%)`;
  const sheenPos = useMotionTemplate`0 0, ${tilt.glareX}% ${tilt.glareY}%`;

  return (
    <div
      className={`relative ${className}`}
      style={{ perspective: 1100 }}
      data-testid="tilt-card"
      data-tilt={tilt.enabled ? 'on' : 'off'}
      {...(tilt.enabled ? tilt.handlers : {})}
    >
      <motion.div
        style={tilt.enabled ? { rotateX: tilt.rotateX, rotateY: tilt.rotateY, transformStyle: 'preserve-3d' } : undefined}
      >
        <motion.div
          style={{ transformStyle: 'preserve-3d' }}
          initial={flip ? { rotateY: -180 } : false}
          animate={{ rotateY: 0 }}
          transition={{ type: 'spring', bounce: 0.2, duration: 1.1, delay: 0.15 }}
        >
          {tilt.enabled &&
            SLAB.map((i) => (
              <div
                key={i}
                aria-hidden
                className={`pointer-events-none absolute inset-0 ${RADIUS}`}
                style={{ transform: `translateZ(${-i * 1.3}px)`, background: i === SLAB.length ? '#3e2619' : '#5b3a29' }}
              />
            ))}
          <div className="relative" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
            {children}
            {tilt.enabled && (
              <motion.div
                aria-hidden
                className={`pointer-events-none absolute inset-0 ${RADIUS} mix-blend-overlay`}
                style={{ backgroundImage: glare, backgroundSize: '100% 100%, 260% 260%', backgroundPosition: sheenPos }}
              />
            )}
          </div>
          {flip && <CardBack />}
        </motion.div>
      </motion.div>
    </div>
  );
}

function CardBack() {
  return (
    <div
      aria-hidden
      data-testid="card-back"
      className={`absolute inset-0 grid place-items-center overflow-hidden border-[6px] border-ink ${RADIUS}`}
      style={{
        transform: 'rotateY(180deg) translateZ(7px)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        background:
          'repeating-linear-gradient(135deg, rgba(255,255,255,0.14) 0 18px, rgba(255,255,255,0) 18px 36px), linear-gradient(160deg, #f47a6b, #c9362b)',
      }}
    >
      <div className="grid aspect-square w-1/2 place-items-center rounded-full border-[6px] border-ink bg-sun shadow-[0_8px_0_#5b3a29]">
        <span className="font-display text-[clamp(3rem,12vw,6rem)] leading-none font-semibold text-ink">?</span>
      </div>
    </div>
  );
}
