import { AnimatePresence, motion } from 'framer-motion';
import { SCREEN_TRANSITION_MS } from '../config/timing';
import { useIdleReset } from '../hooks/useIdleReset';
import { useSession, type Step } from '../hooks/useSession';
import { Home } from './Home';
import { CardScreen } from './CardScreen';
import { Customise } from './Customise';
import { Quiz } from './Quiz';
import { Result } from './Result';

function Screen({ step }: { step: Step }) {
  const s = useSession();
  switch (step) {
    case 'home':
      return <Home onStart={s.start} />;
    case 'quiz':
      return <Quiz />;
    case 'reveal':
      return <Result />;
    case 'customise':
      return <Customise />;
    case 'card':
      return <CardScreen />;
  }
}

/** The participant flow: one route, step state in the session context. */
export function Flow() {
  const s = useSession();
  useIdleReset(s.mode === 'kiosk' && s.step !== 'home', false, s.reset);
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={s.step}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: SCREEN_TRANSITION_MS / 2000 }}
      >
        <Screen step={s.step} />
      </motion.div>
    </AnimatePresence>
  );
}
