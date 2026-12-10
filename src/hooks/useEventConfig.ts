import { env } from '../config/env';

export interface EventConfig {
  eventName: string;
  eventYear: number;
  galleryEnabled: boolean;
}

export type EventConfigState =
  | { status: 'loading' }
  | { status: 'ready'; config: EventConfig }
  | { status: 'missing' }
  | { status: 'error' };

/** Phase 1: read from env. Phase 5 switches the source to Firestore config/event. */
export function useEventConfig(): EventConfigState {
  if (!env.eventName || env.eventYear === null) return { status: 'missing' };
  return { status: 'ready', config: { eventName: env.eventName, eventYear: env.eventYear, galleryEnabled: false } };
}
