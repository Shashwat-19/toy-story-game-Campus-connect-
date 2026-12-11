import { useMemo, useRef, useState } from 'react';
import { CharacterCard, type CharacterCardHandle } from '../components/CharacterCard';
import { QRDisplay } from '../components/QRDisplay';
import { SaveStatus } from '../components/SaveStatus';
import { SelfieLauncher } from '../components/SelfieLauncher';
import { TiltCard } from '../components/TiltCard';
import { getCharacter } from '../data/characters';
import { useCardData } from '../hooks/useCardData';
import { useCardSave } from '../hooks/useCardSave';
import { useEventConfig } from '../hooks/useEventConfig';
import { useIdleReset } from '../hooks/useIdleReset';
import { useSession } from '../hooks/useSession';
import { canvasToPngBlob, downloadPng } from '../services/cardGenerator';
import { cardUrl, resolveBaseUrl } from '../services/qrGenerator';
import { copyText, shareCard } from '../utils/share';

export function CardScreen({ onNextPlayer }: { onNextPlayer: () => void }) {
  const s = useSession();
  const event = useEventConfig();
  const data = useCardData('final');
  const card = useRef<CharacterCardHandle>(null);
  const [note, setNote] = useState<string | null>(null);

  const input = useMemo(() => (data ? { ...data, galleryOptIn: s.optIn } : null), [data, s.optIn]);
  const eventReady = event.status === 'ready' && event.source === 'firestore';
  const { state, retry } = useCardSave(input, eventReady);
  const saving = state.phase === 'saving' || (state.phase === 'error' && state.autoRetry);
  const kiosk = s.mode === 'kiosk';
  useIdleReset(kiosk, saving, onNextPlayer);

  const base = resolveBaseUrl();
  if (!data) return null;
  const url = base ? cardUrl(data.cardId, base) : null;
  const character = getCharacter(data.characterId);
  const confirmed = state.phase === 'confirmed';

  const download = async () => {
    const canvas = card.current?.canvas();
    if (canvas) await downloadPng(canvas, `toy-card-${data.cardId}.png`).catch(() => setNote('Download failed. Try again.'));
  };
  const share = async () => {
    if (!url) return;
    const canvas = card.current?.canvas();
    const png = canvas ? await canvasToPngBlob(canvas).catch(() => null) : null;
    const outcome = await shareCard({
      png,
      filename: `toy-card-${data.cardId}.png`,
      url,
      title: 'Which toy are you?',
      text: `I’m ${character.name}, ${character.title}! What’s yours?`,
    }).catch(() => null);
    setNote(outcome === 'copied' ? 'Link copied!' : outcome === null ? 'Sharing isn’t available here.' : null);
  };
  const copy = async () => {
    if (!url) return;
    await copyText(url).then(
      () => setNote('Link copied!'),
      () => setNote('Couldn’t copy. Long-press the link to copy it.'),
    );
  };

  const problem =
    event.status === 'missing'
      ? 'The event isn’t set up yet, so cards can’t be saved. Please ask an organiser.'
      : !base
        ? 'QR codes are switched off: the organisers need to set VITE_PUBLIC_BASE_URL.'
        : null;

  return (
    <div className={`mx-auto flex min-h-dvh w-full flex-col items-center gap-4 px-4 pt-[max(env(safe-area-inset-top),16px)] pb-8 ${kiosk ? 'max-w-5xl justify-center' : 'max-w-md'}`}>
      <h2 className="title-3d text-center text-4xl">Your card is ready!</h2>
      <div className={`grid w-full items-center gap-6 ${kiosk ? 'md:grid-cols-2' : ''}`}>
        <TiltCard entrance="flip" className={`mx-auto w-full ${kiosk ? 'max-w-[min(100%,62dvh)]' : 'max-w-[min(100%,52dvh)]'}`}>
          <CharacterCard ref={card} data={data} />
        </TiltCard>
        <div className="flex flex-col items-center gap-4">
          {problem ? (
            <p className="max-w-sm text-center font-semibold text-toyred" role="alert">{problem}</p>
          ) : (
            <SaveStatus state={state} onRetry={retry} />
          )}
          {kiosk && confirmed && url && <QRDisplay url={url} size={300} caption="Scan to take your card home and snap a toy selfie" />}
          {!kiosk && (
            <div className="grid w-full grid-cols-1 gap-3">
              <button type="button" className="btn-toy w-full" onClick={download}>
                Download PNG
              </button>
              <SelfieLauncher data={data} shareUrl={confirmed ? url : null} />
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className="btn-soft" onClick={share} disabled={!confirmed || !url}>
                  Share
                </button>
                <button type="button" className="btn-soft" onClick={copy} disabled={!confirmed || !url}>
                  Copy link
                </button>
              </div>
              {confirmed && url && <QRDisplay url={url} size={132} caption="Show a friend" />}
              {confirmed && url && (
                <a href={url} className="text-center text-sm break-all text-ink/70 underline" data-testid="card-link">
                  {url}
                </a>
              )}
            </div>
          )}
          {note && <p className="font-semibold text-ink" role="status">{note}</p>}
          <button type="button" className={kiosk ? 'btn-toy' : 'btn-soft'} onClick={onNextPlayer} disabled={kiosk && saving}>
            {kiosk ? 'Next player' : 'Play again'}
          </button>
          {kiosk && saving && <p className="text-sm text-ink/70">Hang on, we’re still saving this card.</p>}
        </div>
      </div>
    </div>
  );
}
