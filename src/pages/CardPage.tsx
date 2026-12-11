import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CharacterCard, type CharacterCardHandle } from '../components/CharacterCard';
import { Navbar } from '../components/Navbar';
import { QRDisplay } from '../components/QRDisplay';
import { SelfieLauncher } from '../components/SelfieLauncher';
import { TiltCard } from '../components/TiltCard';
import { getCharacter } from '../data/characters';
import { getCard, type CardDoc } from '../services/cardRepository';
import { canvasToPngBlob, downloadPng } from '../services/cardGenerator';
import { cardUrl, resolveBaseUrl } from '../services/qrGenerator';
import { copyText, shareCard } from '../utils/share';

type Load = { status: 'loading' } | { status: 'ready'; card: CardDoc } | { status: 'notfound' } | { status: 'error' };

/** Public card page: re-renders the card from its Firestore metadata. */
export default function CardPage() {
  const { cardId = '' } = useParams();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [note, setNote] = useState<string | null>(null);
  const card = useRef<CharacterCardHandle>(null);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    getCard(cardId).then(
      (c) => !cancelled && setLoad(c ? { status: 'ready', card: c } : { status: 'notfound' }),
      () => !cancelled && setLoad({ status: 'error' }),
    );
    return () => {
      cancelled = true;
    };
  }, [cardId, attempt]);
  const fetchCard = () => {
    setLoad({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  const base = resolveBaseUrl();
  const url = base && load.status === 'ready' ? cardUrl(load.card.cardId, base) : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 px-4 pb-10">
        {load.status === 'loading' && (
          <p className="mt-20 flex items-center gap-2 font-display text-xl" role="status">
            <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-ink border-t-transparent" aria-hidden />
            Finding this card…
          </p>
        )}
        {load.status === 'notfound' && (
          <div className="mt-16 flex flex-col items-center gap-4 text-center">
            <h1 className="title-3d text-4xl">Card not found</h1>
            <p>This toy may have wandered off. Check the link, or find out which toy you are.</p>
            <Link to="/" className="btn-toy">Take the quiz</Link>
          </div>
        )}
        {load.status === 'error' && (
          <div className="mt-16 flex flex-col items-center gap-4 text-center" role="alert">
            <h1 className="title-3d text-3xl">Couldn’t reach the Toy Universe</h1>
            <p>Check your connection and try again.</p>
            <button type="button" className="btn-toy" onClick={fetchCard}>Try again</button>
          </div>
        )}
        {load.status === 'ready' && (
          <>
            <TiltCard entrance="flip" className="w-full max-w-[min(100%,56dvh)]">
              <CharacterCard ref={card} data={load.card} />
            </TiltCard>
            <CardIdentity card={load.card} />
            <div className="grid w-full gap-3">
              <button type="button" className="btn-toy w-full" onClick={() => {
                const c = card.current?.canvas();
                if (c) void downloadPng(c, `toy-card-${load.card.cardId}.png`).catch(() => setNote('Download failed. Try again.'));
              }}>
                Download PNG
              </button>
              <SelfieLauncher data={load.card} shareUrl={url} />
              {url && (
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" className="btn-soft" onClick={async () => {
                    const c = card.current?.canvas();
                    const png = c ? await canvasToPngBlob(c).catch(() => null) : null;
                    const ch = getCharacter(load.card.characterId);
                    const r = await shareCard({ png, filename: `toy-card-${load.card.cardId}.png`, url, title: 'Which toy are you?', text: `${load.card.displayName} is ${ch.name}, ${ch.title}!` }).catch(() => null);
                    setNote(r === 'copied' ? 'Link copied!' : r === null ? 'Sharing isn’t available here.' : null);
                  }}>Share</button>
                  <button type="button" className="btn-soft" onClick={() => copyText(url).then(() => setNote('Link copied!'), () => setNote('Couldn’t copy the link.'))}>
                    Copy link
                  </button>
                </div>
              )}
              {note && <p className="text-center font-semibold" role="status">{note}</p>}
            </div>
            {url && <QRDisplay url={url} size={132} caption="Show a friend" />}
            <Link to="/" className="font-display text-lg underline">Which toy are you? Take the quiz</Link>
          </>
        )}
      </main>
    </div>
  );
}

function CardIdentity({ card }: { card: CardDoc }) {
  const c = getCharacter(card.characterId);
  return (
    <section className="flex flex-col items-center gap-2 text-center">
      <h1 className="font-display text-2xl font-semibold">
        {card.displayName} is the <span className="text-toyred">{c.name}</span>
      </h1>
      <p className="font-display text-lg font-medium">{c.title}</p>
      <p className="text-ink/85">{c.description}</p>
      <ul className="flex flex-wrap justify-center gap-2">
        {c.traits.map((t) => (
          <li key={t} className="rounded-full border-2 border-ink bg-white/80 px-3 py-1 font-display text-sm font-medium">{t}</li>
        ))}
      </ul>
    </section>
  );
}
