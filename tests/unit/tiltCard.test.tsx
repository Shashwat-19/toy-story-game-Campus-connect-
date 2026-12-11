// @vitest-environment jsdom
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useTilt } from '../../src/hooks/useTilt';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TiltCard } from '../../src/components/TiltCard';

type OrientationCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

afterEach(() => {
  delete (globalThis as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent;
});

describe('TiltCard', () => {
  it('renders its content with tilt switched on', () => {
    render(<TiltCard><p>front</p></TiltCard>);
    expect(screen.getByText('front')).toBeTruthy();
    expect(screen.getByTestId('tilt-card').getAttribute('data-tilt')).toBe('on');
  });

  it('shows a card back for the flip-in entrance', () => {
    render(<TiltCard entrance="flip"><p>front</p></TiltCard>);
    expect(screen.getByTestId('card-back')).toBeTruthy();
  });

  it('under reduced motion: no tilt, no flip and no sensor prompt', () => {
    (globalThis as { reducedMotion?: boolean }).reducedMotion = true;
    const requestPermission = vi.fn(() => Promise.resolve('granted' as const));
    (globalThis as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent = { requestPermission };
    render(<TiltCard entrance="flip"><p>front</p></TiltCard>);
    const card = screen.getByTestId('tilt-card');
    expect(card.getAttribute('data-tilt')).toBe('off');
    expect(screen.queryByTestId('card-back')).toBeNull();
    fireEvent.click(card);
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('asks for motion-sensor access once, on the first tap (iOS), and listens only if granted', async () => {
    const requestPermission = vi.fn(() => Promise.resolve('granted' as const));
    (globalThis as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent = { requestPermission };
    const add = vi.spyOn(window, 'addEventListener');
    render(<TiltCard><p>front</p></TiltCard>);
    expect(add.mock.calls.some(([type]) => type === 'deviceorientation')).toBe(false);
    const card = screen.getByTestId('tilt-card');
    fireEvent.pointerDown(card); // a touch's pointerdown isn't a "tap" to iOS: don't ask yet
    expect(requestPermission).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(card);
      fireEvent.click(card);
    });
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(add.mock.calls.some(([type]) => type === 'deviceorientation')).toBe(true);
    add.mockRestore();
  });

  it('does not listen to the sensor when access is refused', async () => {
    const requestPermission = vi.fn(() => Promise.resolve('denied' as const));
    (globalThis as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent = { requestPermission };
    const add = vi.spyOn(window, 'addEventListener');
    render(<TiltCard><p>front</p></TiltCard>);
    await act(async () => {
      fireEvent.click(screen.getByTestId('tilt-card'));
    });
    expect(add.mock.calls.some(([type]) => type === 'deviceorientation')).toBe(false);
    add.mockRestore();
  });

  it('asks again on the next tap if the request itself failed', async () => {
    const requestPermission = vi.fn().mockRejectedValueOnce(new Error('NotAllowedError')).mockResolvedValueOnce('granted');
    (globalThis as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent = { requestPermission };
    render(<TiltCard><p>front</p></TiltCard>);
    const card = screen.getByTestId('tilt-card');
    await act(async () => {
      fireEvent.click(card);
    });
    await act(async () => {
      fireEvent.click(card);
    });
    expect(requestPermission).toHaveBeenCalledTimes(2);
  });

  it('a finger on the card wins over the motion sensor until it lets go', () => {
    (globalThis as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent = {};
    const { result } = renderHook(() => useTilt(12));
    const el = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
    const orient = (gamma: number) =>
      act(() => {
        window.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta: 45, gamma }));
      });
    act(() => result.current.handlers.onPointerMove({ clientX: 0, clientY: 50, currentTarget: el } as unknown as React.PointerEvent<HTMLElement>));
    orient(30);
    expect(result.current.target().ry).toBeCloseTo(-12); // still the finger (left edge)
    act(() => result.current.handlers.onPointerLeave());
    orient(30);
    expect(result.current.target().ry).toBeCloseTo(12); // sensor again
  });

  it('removes the sensor listener when it unmounts', () => {
    (globalThis as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent = {};
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<TiltCard><p>front</p></TiltCard>);
    unmount();
    expect(remove.mock.calls.some(([type]) => type === 'deviceorientation')).toBe(true);
    remove.mockRestore();
  });
});
