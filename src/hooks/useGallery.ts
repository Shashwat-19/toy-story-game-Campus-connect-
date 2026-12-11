import { useEffect, useState } from 'react';
import type { CardDoc } from '../services/cardRepository';
import type { GalleryCounts } from '../services/galleryService';
import { useEventConfig } from './useEventConfig';


export interface GalleryView {
  status: 'loading' | 'live' | 'paused' | 'error';
  cards: CardDoc[];
  featured: CardDoc[];
  counts: GalleryCounts | null;
}

const EMPTY: GalleryView = { status: 'loading', cards: [], featured: [], counts: null };

/** Live gallery: latest 60 approved cards, featured cards and approved counts (refreshed every countsRefreshMs). */
export function useGallery(featuredMax: number, countsRefreshMs: number): GalleryView {
  const event = useEventConfig();
  const known = event.status === 'missing' || (event.status === 'ready' && event.source === 'firestore');
  const enabled = event.status === 'ready' && event.source === 'firestore' && event.config.galleryEnabled;
  const [view, setView] = useState<GalleryView>(EMPTY);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    const stops: (() => void)[] = [];
    const fail = (e: { code?: string }) =>
      !stopped && setView((v) => ({ ...v, status: e.code === 'permission-denied' ? 'paused' : 'error' }));
    void Promise.all([import('../services/firebase'), import('../services/galleryService')]).then(([fb, gs]) => {
      if (stopped) return;
      const { db } = fb.getFirebase();
      stops.push(gs.watchGallery(db, (cards) => !stopped && setView((v) => ({ ...v, status: 'live', cards })), fail));
      stops.push(gs.watchFeatured(db, featuredMax, (featured) => !stopped && setView((v) => ({ ...v, featured })), fail));
      const refresh = () => gs.countGallery(db).then((counts) => !stopped && setView((v) => ({ ...v, counts })), () => undefined);
      void refresh();
      const t = window.setInterval(refresh, countsRefreshMs);
      stops.push(() => window.clearInterval(t));
    }, fail);
    return () => {
      stopped = true;
      stops.forEach((s) => s());
      setView(EMPTY);
    };
  }, [enabled, featuredMax, countsRefreshMs]);

  if (!known) return EMPTY;
  if (!enabled) return { ...EMPTY, status: 'paused' };
  return view;
}
