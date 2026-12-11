import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { CARD_H, CARD_W, renderCardToCanvas, type CardData } from '../services/cardGenerator';

export interface CharacterCardHandle {
  canvas(): HTMLCanvasElement | null;
}

interface Props {
  data: CardData;
  /** Debounce re-renders while typing. */
  debounceMs?: number;
  className?: string;
  onRendered?: () => void;
  /** Toy selfie to put in the art window (never uploaded). */
  photo?: CanvasImageSource;
}

/** Live canvas render of a collectible card, scaled to its container. */
export const CharacterCard = forwardRef<CharacterCardHandle, Props>(function CharacterCard(
  { data, debounceMs = 0, className = '', onRendered, photo },
  ref,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  useImperativeHandle(ref, () => ({ canvas: () => canvas.current }), []);

  const key = JSON.stringify(data);
  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(() => {
      const el = canvas.current;
      if (!el) return;
      renderCardToCanvas(el, JSON.parse(key) as CardData, photo)
        .then(() => {
          if (!cancelled) {
            setError(null);
            onRendered?.();
          }
        })
        .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'Could not draw the card.'));
    }, debounceMs);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [key, debounceMs, onRendered, photo]);

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvas}
        width={CARD_W}
        height={CARD_H}
        role="img"
        aria-label={`Collectible card for ${data.displayName || 'you'}`}
        className="block h-auto w-full rounded-[5%] drop-shadow-[0_16px_20px_rgba(91,58,41,0.28)]"
        data-testid="card-canvas"
      />
      {error && <p className="mt-2 text-center text-sm font-semibold text-toyred">{error}</p>}
    </div>
  );
});
