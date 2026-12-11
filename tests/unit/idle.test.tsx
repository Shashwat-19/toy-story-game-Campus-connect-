// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KIOSK_IDLE_MS } from '../../src/config/timing';
import { PLAYER_ACTIVITY, useIdleReset } from '../../src/hooks/useIdleReset';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useIdleReset', () => {
  it('fires after KIOSK_IDLE_MS of inactivity when enabled', () => {
    const onReset = vi.fn();
    renderHook(() => useIdleReset(true, false, onReset));
    act(() => vi.advanceTimersByTime(KIOSK_IDLE_MS - 1));
    expect(onReset).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('restarts the countdown on user activity', () => {
    const onReset = vi.fn();
    renderHook(() => useIdleReset(true, false, onReset));
    act(() => vi.advanceTimersByTime(KIOSK_IDLE_MS - 1000));
    act(() => {
      window.dispatchEvent(new Event('pointerdown'));
    });
    act(() => vi.advanceTimersByTime(KIOSK_IDLE_MS - 1));
    expect(onReset).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('counts hand-gesture play as activity (no taps on the kiosk)', () => {
    const onReset = vi.fn();
    renderHook(() => useIdleReset(true, false, onReset));
    act(() => vi.advanceTimersByTime(KIOSK_IDLE_MS - 1000));
    act(() => {
      window.dispatchEvent(new Event(PLAYER_ACTIVITY));
    });
    act(() => vi.advanceTimersByTime(KIOSK_IDLE_MS - 1));
    expect(onReset).not.toHaveBeenCalled();
  });

  it('never fires when disabled (phone mode)', () => {
    const onReset = vi.fn();
    renderHook(() => useIdleReset(false, false, onReset));
    act(() => vi.advanceTimersByTime(KIOSK_IDLE_MS * 3));
    expect(onReset).not.toHaveBeenCalled();
  });

  it('waits while paused (card still saving)', () => {
    const onReset = vi.fn();
    const { rerender } = renderHook(({ paused }) => useIdleReset(true, paused, onReset), { initialProps: { paused: true } });
    act(() => vi.advanceTimersByTime(KIOSK_IDLE_MS * 2));
    expect(onReset).not.toHaveBeenCalled();
    rerender({ paused: false });
    act(() => vi.advanceTimersByTime(KIOSK_IDLE_MS));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
