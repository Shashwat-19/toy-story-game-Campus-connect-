import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { ToyBox } from '../components/ToyBox';
import { useEventConfig } from '../hooks/useEventConfig';
import { useSession } from '../hooks/useSession';

export const TAGLINE = "Every toy has a story. What's yours?";

export function Home({ onStart }: { onStart: () => void }) {
  const event = useEventConfig();
  const { mode } = useSession();
  const galleryOn = mode === 'phone' && event.status === 'ready' && event.source === 'firestore' && event.config.galleryEnabled;
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar right={galleryOn ? <Link to="/gallery" className="btn-soft min-h-10 text-base">Gallery</Link> : undefined} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 px-6 pb-10 text-center">
        <ToyBox />
        <h1 className="title-3d text-[2.6rem] leading-none sm:text-5xl">WHICH TOY ARE YOU?</h1>
        <p className="font-display text-xl font-medium text-ink">{TAGLINE}</p>
        <p className="text-base text-ink/80">Answer three quick questions and meet the toy that has been waiting for you.</p>
        <motion.button
          type="button"
          className="btn-toy w-full max-w-xs text-3xl"
          onClick={onStart}
          whileHover={{ scale: 1.03 }}
          data-testid="start"
        >
          START
        </motion.button>
        <p className="min-h-6 text-sm font-semibold tracking-wide text-ink/70" data-testid="event-line">
          {event.status === 'ready' ? `${event.config.eventName} · ${event.config.eventYear}` : ' '}
        </p>
      </main>
    </div>
  );
}
