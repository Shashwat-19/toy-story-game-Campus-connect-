import { useMemo } from 'react';
import type { CardData } from '../services/cardGenerator';
import { rarityFor } from '../utils/hash';
import { normaliseName } from '../utils/validation';
import { useEventConfig } from './useEventConfig';
import { useSession } from './useSession';

/** Card data for the current session. 'preview' shows a friendly placeholder while the name is empty. */
export function useCardData(kind: 'preview' | 'final'): CardData | null {
  const s = useSession();
  const event = useEventConfig();
  const eventName = event.status === 'ready' ? event.config.eventName : '';
  const eventYear = event.status === 'ready' ? event.config.eventYear : new Date().getFullYear();
  return useMemo(() => {
    if (!s.result || !s.cardId) return null;
    const name = normaliseName(s.name);
    return {
      cardId: s.cardId,
      displayName: name || (kind === 'preview' ? 'Your name' : ''),
      characterId: s.result.characterId,
      cardTheme: s.theme,
      rarity: rarityFor(s.cardId),
      eventName,
      eventYear,
    };
  }, [s.result, s.cardId, s.name, s.theme, eventName, eventYear, kind]);
}
