import { useCallback } from 'react';
import { useSession } from './useSession';

/** Back to Home. In kiosk mode the next player also gets a fresh anonymous user. */
export function useNextPlayer(): () => void {
  const s = useSession();
  const { reset, mode } = s;
  return useCallback(() => {
    reset();
    if (mode === 'kiosk') {
      void import('../services/firebase').then((m) => m.freshAnonUser()).catch(() => undefined);
    }
  }, [reset, mode]);
}
