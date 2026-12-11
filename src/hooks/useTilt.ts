import { useMotionValue, useSpring, type MotionValue } from 'framer-motion';
import { useCallback, useEffect, useRef } from 'react';
import { FLAT, tiltFromOrientation, tiltFromPointer, type Tilt } from '../utils/tilt';
import { useReducedMotionPref } from './useReducedMotionPref';

/** Critically damped: the card follows the finger without wobbling (Apple's default UI spring). */
const SPRING = { bounce: 0, duration: 0.4 };

type OrientationCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

function orientationApi(): OrientationCtor | null {
  const api = (globalThis as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent;
  return api ?? null;
}

export interface TiltBinding {
  enabled: boolean;
  rotateX: MotionValue<number>;
  rotateY: MotionValue<number>;
  glareX: MotionValue<number>;
  glareY: MotionValue<number>;
  handlers: {
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerLeave: () => void;
    onPointerDown: () => void;
  };
}

/**
 * Pointer and motion-sensor tilt for a 3D card. Android sends orientation without asking; iOS needs
 * permission, which may only be requested from a tap, so we ask on the first tap on the card.
 * Under prefers-reduced-motion everything stays flat and no sensor is used.
 */
export function useTilt(max = 12): TiltBinding {
  const reduce = useReducedMotionPref();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const rotateX = useSpring(rx, SPRING);
  const rotateY = useSpring(ry, SPRING);
  const glareX = useSpring(gx, SPRING);
  const glareY = useSpring(gy, SPRING);
  const asked = useRef(false);
  const listening = useRef<((e: DeviceOrientationEvent) => void) | null>(null);

  const apply = useCallback(
    (t: Tilt) => {
      rx.set(t.rx);
      ry.set(t.ry);
      gx.set(t.gx);
      gy.set(t.gy);
    },
    [rx, ry, gx, gy],
  );

  const listen = useCallback(() => {
    if (listening.current) return;
    const on = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return; // desktops send empty readings
      apply(tiltFromOrientation(e.beta, e.gamma, max));
    };
    listening.current = on;
    window.addEventListener('deviceorientation', on);
  }, [apply, max]);

  useEffect(() => {
    if (reduce) return;
    const api = orientationApi();
    if (api && typeof api.requestPermission !== 'function') listen();
    return () => {
      if (listening.current) window.removeEventListener('deviceorientation', listening.current);
      listening.current = null;
    };
  }, [reduce, listen]);

  const onPointerDown = useCallback(() => {
    if (reduce || asked.current) return;
    const api = orientationApi();
    if (!api || typeof api.requestPermission !== 'function') return;
    asked.current = true;
    api.requestPermission().then(
      (answer) => answer === 'granted' && listen(),
      () => undefined,
    );
  }, [reduce, listen]);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reduce) return;
      apply(tiltFromPointer(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect(), max));
    },
    [reduce, apply, max],
  );
  const onPointerLeave = useCallback(() => apply(FLAT), [apply]);

  return { enabled: !reduce, rotateX, rotateY, glareX, glareY, handlers: { onPointerMove, onPointerLeave, onPointerDown } };
}
