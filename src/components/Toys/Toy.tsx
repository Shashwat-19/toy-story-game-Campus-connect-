import { motion } from 'framer-motion';
import { getCharacter, type CharacterId } from '../../data/characters';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { toyDataUrl } from '.';

interface ToyProps {
  id: CharacterId;
  /** Rendered width in px; height follows the 4:5 art ratio. Omit to fill the parent's width. */
  size?: number;
  className?: string;
  /** Gentle idle float. Ignored under prefers-reduced-motion. */
  float?: boolean;
  delay?: number;
}

export function Toy({ id, size, className = '', float = false, delay = 0 }: ToyProps) {
  const reduce = useReducedMotionPref();
  const img = (
    <img
      src={toyDataUrl(id)}
      alt={getCharacter(id).name}
      width={size ?? 240}
      height={Math.round((size ?? 240) * 1.25)}
      draggable={false}
      className={`pointer-events-none select-none drop-shadow-[0_10px_12px_rgba(91,58,41,0.18)] ${size ? '' : 'h-auto w-full'}`}
    />
  );
  if (!float || reduce) return <div className={className}>{img}</div>;
  return (
    <motion.div
      className={className}
      animate={{ y: [0, -8, 0], rotate: [0, 1.5, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay }}
    >
      {img}
    </motion.div>
  );
}
