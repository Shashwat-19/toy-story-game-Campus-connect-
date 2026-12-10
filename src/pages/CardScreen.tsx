import { useRef, useState } from 'react';
import { CharacterCard, type CharacterCardHandle } from '../components/CharacterCard';
import { useCardData } from '../hooks/useCardData';
import { useSession } from '../hooks/useSession';
import { downloadPng } from '../services/cardGenerator';

export function CardScreen() {
  const s = useSession();
  const data = useCardData('final');
  const card = useRef<CharacterCardHandle>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data) return null;

  const download = async () => {
    const canvas = card.current?.canvas();
    if (!canvas) return;
    try {
      await downloadPng(canvas, `toy-card-${data.cardId}.png`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Download failed. Try again.');
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center gap-4 px-4 pt-[max(env(safe-area-inset-top),16px)] pb-8">
      <h2 className="title-3d text-center text-4xl">Your card is ready!</h2>
      <CharacterCard ref={card} data={data} className="w-full max-w-[min(100%,58dvh)]" />
      {s.mode === 'phone' && (
        <button type="button" className="btn-toy w-full" onClick={download}>
          Download PNG
        </button>
      )}
      {msg && <p className="text-sm font-semibold text-toyred">{msg}</p>}
    </div>
  );
}
