import { useEffect, useState } from 'react';
import { qrDataUrl } from '../services/qrGenerator';

/** QR for an absolute card URL. Callers only render it after the server confirmed the card. */
export function QRDisplay({ url, size, caption }: { url: string; size: number; caption: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    qrDataUrl(url, size * 2)
      .then((s) => !cancelled && setSrc(s))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [url, size]);

  return (
    <figure className="flex flex-col items-center gap-2" data-testid="qr" data-url={url}>
      <div className="rounded-3xl border-[3px] border-ink bg-white p-3 shadow-[0_6px_0_#e2cfae]" style={{ width: size + 30, height: size + 30 }}>
        {src && <img src={src} width={size} height={size} alt={`QR code linking to ${url}`} />}
        {failed && <p className="p-4 text-center text-sm text-toyred">Couldn’t draw the QR code.</p>}
      </div>
      <figcaption className="text-center font-display text-lg font-medium">{caption}</figcaption>
    </figure>
  );
}
