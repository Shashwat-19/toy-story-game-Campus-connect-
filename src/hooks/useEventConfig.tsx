import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { env } from '../config/env';

export interface EventConfig {
  eventName: string;
  eventYear: number;
  galleryEnabled: boolean;
}

export type EventConfigState =
  | { status: 'loading' }
  | { status: 'ready'; config: EventConfig; source: 'env' | 'firestore' }
  | { status: 'missing' }
  | { status: 'error' };

/** First paint uses VITE_EVENT_* until config/event arrives from Firestore. */
function fallback(): EventConfigState {
  if (!env.eventName || env.eventYear === null) return { status: 'loading' };
  return { status: 'ready', source: 'env', config: { eventName: env.eventName, eventYear: env.eventYear, galleryEnabled: false } };
}

const Ctx = createContext<EventConfigState>(fallback());

/** Subscribes to config/event once for the whole app, after first paint. */
export function EventConfigProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<EventConfigState>(fallback);

  useEffect(() => {
    let unsub: () => void = () => undefined;
    let cancelled = false;
    const start = () =>
      import('../services/eventConfig')
        .then((m) => {
          if (cancelled) return;
          unsub = m.watchEventConfig(
            (cfg) => setState(cfg ? { status: 'ready', source: 'firestore', config: cfg } : { status: 'missing' }),
            () => setState((s) => (s.status === 'ready' ? s : { status: 'error' })),
          );
        })
        .catch(() => !cancelled && setState((s) => (s.status === 'ready' ? s : { status: 'error' })));
    // Wait for the page's own load, then idle: the Firebase chunk (~190 KB) must not
    // compete with the entry bundle for bandwidth on slow phones (Lighthouse LCP).
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const onLoad = () => idle(() => void start());
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener('load', onLoad);
      unsub();
    };
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export function useEventConfig(): EventConfigState {
  return useContext(Ctx);
}
