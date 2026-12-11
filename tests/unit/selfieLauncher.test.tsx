// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CardData } from '../../src/services/cardGenerator';

vi.mock('../../src/components/SelfieBooth', () => ({
  default: ({ onClose, shareUrl }: { onClose: () => void; shareUrl?: string | null }) => (
    <div role="dialog" aria-label="Toy selfie">
      <span>share: {shareUrl}</span>
      <button type="button" onClick={onClose}>Close</button>
    </div>
  ),
}));

const { SelfieLauncher } = await import('../../src/components/SelfieLauncher');
const data: CardData = { cardId: 'abcdefghij', displayName: 'Asha', characterId: 'kite', cardTheme: 'classic', rarity: 'common', eventName: 'Fest', eventYear: 2027 };

function setMedia(on: boolean) {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: on ? { getUserMedia: () => Promise.reject(new Error('x')) } : undefined });
}
afterEach(() => setMedia(false));

describe('SelfieLauncher', () => {
  it('is hidden on devices without a camera API', () => {
    setMedia(false);
    render(<SelfieLauncher data={data} shareUrl={null} />);
    expect(screen.queryByRole('button', { name: /toy selfie/i })).toBeNull();
  });

  it('opens the booth on tap and closes it again', async () => {
    setMedia(true);
    render(<SelfieLauncher data={data} shareUrl="https://x.test/card/abcdefghij" />);
    expect(screen.queryByRole('dialog')).toBeNull(); // booth code isn't even loaded until asked for
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /toy selfie/i }));
    });
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByText('share: https://x.test/card/abcdefghij')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
