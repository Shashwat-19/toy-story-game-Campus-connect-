import { doc, onSnapshot } from 'firebase/firestore';
import type { EventConfig } from '../hooks/useEventConfig';
import { getFirebase } from './firebase';

export function parseEventConfig(d: Record<string, unknown> | undefined): EventConfig | null {
  if (!d || typeof d.eventName !== 'string' || typeof d.eventYear !== 'number' || typeof d.galleryEnabled !== 'boolean') return null;
  return { eventName: d.eventName, eventYear: d.eventYear, galleryEnabled: d.galleryEnabled };
}

/** Live config/event. Calls back with null when the doc is missing or malformed. */
export function watchEventConfig(next: (cfg: EventConfig | null) => void, fail: (e: Error) => void): () => void {
  return onSnapshot(
    doc(getFirebase().db, 'config', 'event'),
    (snap) => next(parseEventConfig(snap.data())),
    fail,
  );
}
