import { motion } from 'framer-motion';

export function ProgressIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex gap-2" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <motion.span
            key={i}
            className="h-3 rounded-full border-2 border-ink"
            animate={{ width: i === current ? 36 : 14, backgroundColor: i <= current ? '#e8483b' : '#fff6e5' }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          />
        ))}
      </div>
      <span className="text-sm font-semibold text-ink/70">{`Question ${current + 1} of ${total}`}</span>
    </div>
  );
}
