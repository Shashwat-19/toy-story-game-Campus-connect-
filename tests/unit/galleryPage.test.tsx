// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GalleryView } from '../../src/hooks/useGallery';
import type { CardDoc } from '../../src/services/cardRepository';

const view: { current: GalleryView } = { current: { status: 'loading', cards: [], featured: [], counts: null } };
const hookArgs: unknown[][] = [];
vi.mock('../../src/hooks/useGallery', () => ({
  useGallery: (...args: unknown[]) => {
    hookArgs.push(args);
    return view.current;
  },
}));
const { default: Gallery, SPOTLIGHT_MS } = await import('../../src/pages/Gallery');

const card = (n: number, displayName: string, characterId: CardDoc['characterId'], featured = false): CardDoc => ({
  cardId: `card${String(n).padStart(6, '0')}`, displayName, characterId, cardTheme: 'classic', rarity: 'rare', eventName: 'F', eventYear: 2027,
  characterName: '', personalityTitle: '', traits: [], createdAt: new Date(), galleryOptIn: true, galleryStatus: 'approved', featured,
});
const cards = [card(1, 'Asha', 'kite'), card(2, 'Ravi', 'teddy'), card(3, 'Ashwin', 'kite', true), card(4, 'Meera', 'rubber-duck', true)];
const live = (over: Partial<GalleryView> = {}): GalleryView => ({
  status: 'live',
  cards,
  featured: cards.filter((c) => c.featured),
  counts: { total: 42, perCharacter: { 'tin-soldier': 1, 'paper-rocket': 2, kite: 20, teddy: 9, 'chess-knight': 3, 'rubber-duck': 4, kaleidoscope: 2, 'spinning-top': 1 } },
  ...over,
});

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Gallery />
    </MemoryRouter>,
  );
const names = () => within(screen.getByTestId('gallery-grid')).queryAllByTestId('gallery-name').map((n) => n.textContent);

beforeEach(() => {
  view.current = live();
});
afterEach(() => vi.useRealTimers());

describe('Gallery page', () => {
  it('shows the title, the total and every loaded card', () => {
    renderAt('/gallery');
    expect(screen.getByRole('heading', { name: 'THE TOY UNIVERSE' })).toBeTruthy();
    expect(screen.getByText(/42 cards/)).toBeTruthy();
    expect(names()).toEqual(['Asha', 'Ravi', 'Ashwin', 'Meera']);
  });

  // Removed tiles play an exit animation first, so wait for them to leave.
  it('narrows the grid with a character chip', async () => {
    renderAt('/gallery');
    fireEvent.click(screen.getByRole('button', { name: /^Kite/ }));
    await waitFor(() => expect(names()).toEqual(['Asha', 'Ashwin']));
    fireEvent.click(screen.getByRole('button', { name: /^All/ }));
    await waitFor(() => expect(names()).toHaveLength(4));
  });

  it('searches nicknames and says the search covers the latest 60', async () => {
    renderAt('/gallery');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ash' } });
    await waitFor(() => expect(names()).toEqual(['Asha', 'Ashwin']));
    expect(screen.getByText(/latest 60/i)).toBeTruthy();
  });

  it('shows the latest featured card in the spotlight', () => {
    renderAt('/gallery');
    expect(within(screen.getByTestId('spotlight')).getByText('Ashwin')).toBeTruthy();
  });

  it('shows a friendly paused state when the gallery is off', () => {
    view.current = { status: 'paused', cards: [], featured: [], counts: null };
    renderAt('/gallery');
    expect(screen.getByText(/taking a nap/i)).toBeTruthy();
    expect(screen.queryByTestId('gallery-grid')).toBeNull();
  });

  it('shows an empty state with a way to play', () => {
    view.current = live({ cards: [], featured: [], counts: { total: 0, perCharacter: live().counts!.perCharacter } });
    renderAt('/gallery');
    expect(screen.getByText(/be the first/i)).toBeTruthy();
  });

  it('big-screen mode hides the controls and cycles the spotlight', async () => {
    vi.useFakeTimers();
    renderAt('/gallery?display=1');
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('button', { name: /^All/ })).toBeNull();
    const spot = () => within(screen.getByTestId('spotlight')).getByTestId('spotlight-name').textContent;
    expect(spot()).toBe('Ashwin');
    await act(() => vi.advanceTimersByTimeAsync(SPOTLIGHT_MS));
    expect(spot()).toBe('Meera');
    await act(() => vi.advanceTimersByTimeAsync(SPOTLIGHT_MS));
    expect(spot()).toBe('Ashwin');
  });

  // Review finding: every phone ran 9 count queries a minute against the Spark read quota.
  it('refreshes counts every 5 minutes on phones and every minute on the big screen', () => {
    view.current = live();
    hookArgs.length = 0;
    renderAt('/gallery');
    expect(hookArgs.at(-1)?.[1]).toBe(5 * 60_000);
    hookArgs.length = 0;
    renderAt('/gallery?display=1');
    expect(hookArgs.at(-1)?.[1]).toBe(60_000);
  });

  it('big-screen mode falls back to the latest cards when nothing is featured', () => {
    view.current = live({ featured: [] });
    renderAt('/gallery?display=1');
    expect(within(screen.getByTestId('spotlight')).getByTestId('spotlight-name').textContent).toBe('Asha');
  });
});
