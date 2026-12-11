import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CharacterCard } from '../components/CharacterCard';
import { GalleryCard } from '../components/GalleryCard';
import { Navbar } from '../components/Navbar';
import { QRDisplay } from '../components/QRDisplay';
import { Toy } from '../components/Toys/Toy';
import { CHARACTERS, getCharacter, type CharacterId } from '../data/characters';
import { COUNTS_REFRESH_DISPLAY_MS, COUNTS_REFRESH_PHONE_MS } from '../config/timing';
import { useGallery } from '../hooks/useGallery';
import type { CardDoc } from '../services/cardRepository';
import type { GalleryCounts } from '../services/galleryService';
import { resolveBaseUrl } from '../services/qrGenerator';
import { filterCards, spotlightAt } from '../utils/galleryFilter';

export const SPOTLIGHT_MS = 8_000;

function Distribution({ counts }: { counts: GalleryCounts }) {
  const max = Math.max(1, ...Object.values(counts.perCharacter));
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Cards per toy">
      {CHARACTERS.map((c) => {
        const n = counts.perCharacter[c.id] ?? 0;
        return (
          <li key={c.id} className="grid grid-cols-[1.75rem_6.5rem_1fr_2.5rem] items-center gap-2 text-sm">
            <Toy id={c.id} size={28} />
            <span className="truncate font-semibold">{c.name}</span>
            <span className="h-3 overflow-hidden rounded-full border-2 border-ink bg-white">
              <motion.span className="block h-full" style={{ background: c.accent }} initial={{ width: 0 }} animate={{ width: `${(n / max) * 100}%` }} />
            </span>
            <span className="text-right font-bold tabular-nums">{n}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Spotlight({ card, big }: { card: CardDoc; big: boolean }) {
  const c = getCharacter(card.characterId);
  return (
    <section data-testid="spotlight" className="flex flex-col items-center gap-2" aria-label="Spotlight">
      <p className="font-display text-sm font-semibold tracking-widest text-toyred">★ SPOTLIGHT ★</p>
      <AnimatePresence mode="wait">
        <motion.div
          key={card.cardId}
          initial={{ opacity: 0, rotateY: -30, scale: 0.9 }}
          animate={{ opacity: 1, rotateY: 0, scale: 1 }}
          exit={{ opacity: 0, rotateY: 30, scale: 0.9 }}
          transition={{ duration: 0.45 }}
          className={big ? 'w-[min(30vw,44vh)]' : 'w-56'}
        >
          <CharacterCard data={card} />
        </motion.div>
      </AnimatePresence>
      <p className={`font-display font-semibold ${big ? 'text-4xl' : 'text-xl'}`} data-testid="spotlight-name">
        {card.displayName}
      </p>
      <p className={big ? 'text-xl' : 'text-sm'}>{c.name} · {c.title}</p>
    </section>
  );
}

export default function Gallery() {
  const [params] = useSearchParams();
  const display = params.get('display') === '1';
  const g = useGallery(display ? 10 : 1, display ? COUNTS_REFRESH_DISPLAY_MS : COUNTS_REFRESH_PHONE_MS);
  const [character, setCharacter] = useState<CharacterId | null>(null);
  const [search, setSearch] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!display) return;
    const t = window.setInterval(() => setTick((n) => n + 1), SPOTLIGHT_MS);
    return () => window.clearInterval(t);
  }, [display]);

  const shown = useMemo(() => filterCards(g.cards, character, search), [g.cards, character, search]);
  const spotlight = display ? spotlightAt(g.featured, g.cards, tick) : (g.featured[0] ?? null);
  const base = resolveBaseUrl();

  const header = (
    <div className="text-center">
      <h1 className={`title-3d ${display ? 'text-7xl' : 'text-5xl'}`}>THE TOY UNIVERSE</h1>
      {g.counts && (
        <p className={`mt-2 font-display font-medium ${display ? 'text-3xl' : 'text-lg'}`}>
          {g.counts.total.toLocaleString('en-IN')} {g.counts.total === 1 ? 'card' : 'cards'} in the gallery
        </p>
      )}
    </div>
  );

  if (g.status === 'paused' || g.status === 'loading' || g.status === 'error') {
    return (
      <div className="flex min-h-dvh flex-col">
        {!display && <Navbar />}
        <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          {header}
          {g.status === 'loading' && <p role="status">Opening the toy box…</p>}
          {g.status === 'paused' && (
            <>
              <Toy id="teddy" size={140} float />
              <p className="font-display text-xl">The gallery is taking a nap. Check back soon!</p>
            </>
          )}
          {g.status === 'error' && <p role="alert">We couldn’t load the gallery. Check your connection and refresh.</p>}
        </main>
      </div>
    );
  }

  const grid = (cards: CardDoc[]) =>
    cards.length ? (
      <ul data-testid="gallery-grid" className={`grid gap-3 ${display ? 'grid-cols-4 xl:grid-cols-6' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'}`}>
        <AnimatePresence initial={false}>
          {cards.map((c) => (
            <GalleryCard key={c.cardId} card={c} />
          ))}
        </AnimatePresence>
      </ul>
    ) : (
      <div data-testid="gallery-grid" className="py-10 text-center">
        <p className="font-display text-xl">{g.cards.length ? 'No cards match that search.' : 'No cards yet. Be the first to join the Toy Universe!'}</p>
        {!display && !g.cards.length && (
          <Link to="/" className="btn-toy mt-4">Find your toy</Link>
        )}
      </div>
    );

  if (display) {
    return (
      <main className="grid h-dvh grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-8 overflow-hidden p-8">
        <div className="flex flex-col items-center justify-center gap-4">
          {spotlight && <Spotlight card={spotlight} big />}
          {base && <QRDisplay url={base} size={130} caption="Scan to find your toy!" />}
        </div>
        <div className="flex flex-col gap-6 overflow-hidden">
          {header}
          {g.counts && <Distribution counts={g.counts} />}
          {grid(g.cards.slice(0, 12))}
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar right={<Link to="/" className="btn-soft min-h-10 text-base">Play</Link>} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-12">
        {header}
        <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
          {spotlight && <Spotlight card={spotlight} big={false} />}
          {g.counts && (
            <div className="rounded-3xl border-[3px] border-ink bg-white/80 p-4">
              <h2 className="mb-2 font-display text-lg font-semibold">Who’s in the universe</h2>
              <Distribution counts={g.counts} />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by toy">
            <button type="button" aria-pressed={character === null} onClick={() => setCharacter(null)} className={`btn-soft min-h-11 shrink-0 text-base ${character === null ? 'bg-sun!' : ''}`}>
              All
            </button>
            {CHARACTERS.map((c) => (
              <button key={c.id} type="button" aria-pressed={character === c.id} onClick={() => setCharacter(c.id)} className={`btn-soft min-h-11 shrink-0 text-base ${character === c.id ? 'bg-sun!' : ''}`}>
                {c.name}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1">
            <span className="sr-only">Search nicknames</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search nicknames"
              className="h-12 rounded-2xl border-[3px] border-ink bg-white px-4 font-display text-lg outline-none focus:border-sky"
            />
            <span className="text-xs text-ink/70">Search covers the latest 60 cards.</span>
          </label>
        </div>
        {grid(shown)}
      </main>
    </div>
  );
}
