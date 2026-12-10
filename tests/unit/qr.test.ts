import { describe, expect, it } from 'vitest';
import { cardUrl, qrDataUrl, resolveBaseUrl } from '../../src/services/qrGenerator';

describe('resolveBaseUrl', () => {
  it('uses VITE_PUBLIC_BASE_URL when set', () => {
    expect(resolveBaseUrl({ publicBaseUrl: 'https://toys.example.com', useEmulators: false }, 'http://localhost:5173')).toBe('https://toys.example.com');
  });
  it('falls back to the page origin only when running against the emulators', () => {
    expect(resolveBaseUrl({ publicBaseUrl: null, useEmulators: true }, 'http://localhost:4173')).toBe('http://localhost:4173');
    expect(resolveBaseUrl({ publicBaseUrl: null, useEmulators: false }, 'http://localhost:4173')).toBeNull();
  });
});

describe('cardUrl', () => {
  it('builds an absolute card URL', () => {
    expect(cardUrl('AbCdEfGh12', 'https://toys.example.com')).toBe('https://toys.example.com/card/AbCdEfGh12');
  });
  it('rejects a malformed card id', () => {
    expect(() => cardUrl('../admin', 'https://toys.example.com')).toThrow();
  });
});

describe('qrDataUrl', () => {
  it('renders a PNG data URL for an https link', async () => {
    expect(await qrDataUrl('https://toys.example.com/card/AbCdEfGh12', 256)).toMatch(/^data:image\/png;base64,/);
  });
  it.each(['blob:https://x/1', '/card/abc', 'javascript:alert(1)', 'file:///etc/passwd'])('refuses %s', async (u) => {
    await expect(qrDataUrl(u, 256)).rejects.toThrow();
  });
});
