import { motion } from 'framer-motion';
import type { AnswerKey, Question } from '../data/questions';
import { QuizIcon } from './QuizIcons';

const TINTS = ['#ffe9a8', '#d6effc', '#ffd6cf', '#d8f2df'];

interface Props {
  question: Question;
  selected: AnswerKey | null;
  onSelect: (key: AnswerKey) => void;
}

export function QuizQuestion({ question, selected, onSelect }: Props) {
  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-center font-display text-[1.65rem] leading-tight font-semibold text-ink">{question.text}</h2>
      <div className="grid grid-cols-2 gap-3" style={{ perspective: 700 }}>
        {question.options.map((o, i) => {
          const isSel = selected === o.key;
          return (
            <motion.button
              key={o.key}
              type="button"
              aria-pressed={isSel}
              onClick={() => onSelect(o.key)}
              whileHover={{ rotateX: 8, y: -2 }}
              whileTap={{ scale: 0.95, rotateX: 14 }}
              animate={isSel ? { scale: [1, 1.06, 1], y: -4 } : { scale: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`relative flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl border-[3px] p-3 text-center font-display text-[1.05rem] leading-snug font-medium text-ink transition-colors ${
                isSel ? 'border-toyred shadow-[0_6px_0_#c9362b]' : 'border-ink shadow-[0_5px_0_#e2cfae]'
              }`}
              style={{ backgroundColor: isSel ? '#fffdf6' : TINTS[i] }}
            >
              <QuizIcon name={o.icon} className="h-11 w-11" />
              <span>{o.label}</span>
              {isSel && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 grid h-8 w-8 place-items-center rounded-full border-[3px] border-ink bg-mint text-lg"
                  aria-hidden
                >
                  ✓
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
