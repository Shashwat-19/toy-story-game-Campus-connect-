import { env, type AppEnv } from '../config/env';
import { CARD_ID_RE } from './cardIds';

/**
 * The base URL for QR codes and share links. Uses VITE_PUBLIC_BASE_URL; only
 * when running against the local emulators does it fall back to the page origin.
 */
export function resolveBaseUrl(e: Pick<AppEnv, 'publicBaseUrl' | 'useEmulators'> = env, origin = globalThis.location?.origin ?? ''): string | null {
  if (e.publicBaseUrl) return e.publicBaseUrl;
  return e.useEmulators && /^https?:\/\//.test(origin) ? origin : null;
}

export function cardUrl(cardId: string, base: string): string {
  if (!CARD_ID_RE.test(cardId)) throw new Error('Invalid card id');
  return `${base.replace(/\/+$/, '')}/card/${cardId}`;
}

export async function qrDataUrl(url: string, size: number): Promise<string> {
  if (!/^https?:\/\/[^/\s]+/i.test(url)) throw new Error('QR codes must point to an http(s) URL');
  const QRCode = (await import('qrcode')).default;
  return QRCode.toDataURL(url, { width: size, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#5b3a29', light: '#ffffff' } });
}
