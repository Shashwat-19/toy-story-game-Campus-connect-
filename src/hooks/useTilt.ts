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
  /** The tilt the springs are heading to (for tests and debugging). */
  target: () => Tilt;
  handlers: {
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerLeave: () => void;
    onPointerCancel: () => void;
    onClick: () => void;
  };
}

/**
 * Pointer and motion-sensor tilt for a 3D card. Android sends orientation without asking; iOS needs
 * permission, which may only be requested from a real tap (click, not pointerdown), so we ask on the
 * first tap on the card. While a finger or mouse is on the card it wins over the sensor.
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
  const asked = useRef<'no' | 'asking' | 'answered'>('no');
  const pointerActive = useRef(false);
  const current = useRef<Tilt>({ ...FLAT });
  const listening = useRef<((e: DeviceOrientationEvent) => void) | null>(null);

  const apply = useCallback(
    (t: Tilt) => {
      current.current = t;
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
      if (pointerActive.current) return; // the finger on the card wins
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

  const onClick = useCallback(() => {
    if (reduce || asked.current !== 'no') return;
    const api = orientationApi();
    if (!api || typeof api.requestPermission !== 'function') return;
    asked.current = 'asking';
    api.requestPermission().then(
      (answer) => {
        asked.current = 'answered'; // iOS remembers a refusal; don't nag
        if (answer === 'granted') listen();
      },
      () => {
        asked.current = 'no'; // the request itself failed (e.g. not counted as a tap): try on the next tap
      },
    );
  }, [reduce, listen]);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reduce) return;
      pointerActive.current = true;
      apply(tiltFromPointer(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect(), max));
    },
    [reduce, apply, max],
  );
  const onPointerLeave = useCallback(() => {
    pointerActive.current = false;
    apply(FLAT);
  }, [apply]);

  return {
    enabled: !reduce,
    rotateX,
    rotateY,
    glareX,
    glareY,
    target: () => current.current,
    handlers: { onPointerMove, onPointerLeave, onPointerCancel: onPointerLeave, onClick },
  };
}
