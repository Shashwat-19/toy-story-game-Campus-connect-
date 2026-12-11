// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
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
    fireEvent.pointerDown(card);
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('asks for motion-sensor access once, on the first tap (iOS), and listens only if granted', async () => {
    const requestPermission = vi.fn(() => Promise.resolve('granted' as const));
    (globalThis as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent = { requestPermission };
    const add = vi.spyOn(window, 'addEventListener');
    render(<TiltCard><p>front</p></TiltCard>);
    expect(add.mock.calls.some(([type]) => type === 'deviceorientation')).toBe(false);
    const card = screen.getByTestId('tilt-card');
    await act(async () => {
      fireEvent.pointerDown(card);
      fireEvent.pointerDown(card);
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
      fireEvent.pointerDown(screen.getByTestId('tilt-card'));
    });
    expect(add.mock.calls.some(([type]) => type === 'deviceorientation')).toBe(false);
    add.mockRestore();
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
