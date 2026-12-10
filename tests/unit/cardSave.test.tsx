// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKOFF_MS, SLOW_SAVE_MS, useCardSave } from '../../src/hooks/useCardSave';
import { SaveError, type SaveInput } from '../../src/services/cardRepository';

const input: SaveInput = {
  cardId: 'AbCdEfGh12', displayName: 'Asha', characterId: 'kite', cardTheme: 'classic', rarity: 'common',
  eventName: 'Fest', eventYear: 2027, galleryOptIn: true,
};
const flush = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useCardSave', () => {
  it('stays idle until it is enabled', async () => {
    const save = vi.fn(async () => 'confirmed' as const);
    const { result } = renderHook(() => useCardSave(input, false, save));
    await flush(100);
    expect(save).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe('idle');
  });

  it('confirms after the server accepts the write', async () => {
    const save = vi.fn(async () => 'confirmed' as const);
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush();
    expect(result.current.state.phase).toBe('confirmed');
    expect(save).toHaveBeenCalledWith(input);
  });

  it('flags a slow save while the write is still pending', async () => {
    const save = vi.fn(() => new Promise<'confirmed'>(() => undefined));
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush(SLOW_SAVE_MS - 1);
    expect(result.current.state).toEqual({ phase: 'saving', slow: false });
    await flush(1);
    expect(result.current.state).toEqual({ phase: 'saving', slow: true });
  });

  it('waits out the rate limit and retries with the same card', async () => {
    const save = vi.fn().mockRejectedValueOnce(new SaveError('rate_limited', 'wait', 3000)).mockResolvedValue('confirmed');
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush();
    expect(result.current.state.phase).toBe('saving');
    await flush(2999);
    expect(save).toHaveBeenCalledTimes(1);
    await flush(1);
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1]![0]).toBe(input);
    expect(result.current.state.phase).toBe('confirmed');
  });

  it('backs off 2/4/8/16 s on failures, then waits for a manual retry', async () => {
    const save = vi.fn().mockRejectedValue(new SaveError('unknown', 'nope'));
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush();
    for (const [i, ms] of BACKOFF_MS.entries()) {
      expect(result.current.state).toMatchObject({ phase: 'error', autoRetry: true });
      await flush(ms);
      expect(save).toHaveBeenCalledTimes(i + 2);
    }
    expect(result.current.state).toMatchObject({ phase: 'error', autoRetry: false, kind: 'unknown' });
    await flush(60_000);
    expect(save).toHaveBeenCalledTimes(BACKOFF_MS.length + 1);
    save.mockResolvedValueOnce('confirmed');
    act(() => result.current.retry());
    await flush();
    expect(result.current.state.phase).toBe('confirmed');
  });

  it('keeps retrying while offline, well past the backoff list', async () => {
    const save = vi.fn().mockRejectedValue(new SaveError('offline', 'offline'));
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush(5 * 60_000);
    expect(save.mock.calls.length).toBeGreaterThan(BACKOFF_MS.length + 5);
    expect(result.current.state).toMatchObject({ phase: 'error', kind: 'offline', autoRetry: true });
  });

  it('retries at once when the browser comes back online', async () => {
    const save = vi.fn().mockRejectedValueOnce(new SaveError('offline', 'offline')).mockResolvedValue('confirmed');
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush();
    expect(result.current.state.phase).toBe('error');
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await flush();
    expect(save).toHaveBeenCalledTimes(2);
    expect(result.current.state.phase).toBe('confirmed');
  });

  it('does not retry when the card limit is reached', async () => {
    const save = vi.fn().mockRejectedValue(new SaveError('limit_reached', 'max'));
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush(60_000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(result.current.state).toMatchObject({ phase: 'error', kind: 'limit_reached', autoRetry: false });
  });

  it('treats a failed chunk download as offline and keeps retrying', async () => {
    const save = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch dynamically imported module: /assets/x.js')).mockResolvedValue('confirmed');
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush();
    expect(result.current.state).toMatchObject({ phase: 'error', kind: 'offline', autoRetry: true });
  });

  it('treats a non-SaveError as unknown', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValue('confirmed');
    const { result } = renderHook(() => useCardSave(input, true, save));
    await flush();
    expect(result.current.state).toMatchObject({ phase: 'error', kind: 'unknown', autoRetry: true });
    await flush(BACKOFF_MS[0]);
    expect(result.current.state.phase).toBe('confirmed');
  });
});
