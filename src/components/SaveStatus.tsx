import type { SaveState } from '../hooks/useCardSave';

export function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state.phase === 'confirmed' || state.phase === 'idle') {
    return state.phase === 'confirmed' ? (
      <p className="font-display text-lg font-medium text-[#2f7f55]" role="status">
        ✓ Saved to the Toy Universe
      </p>
    ) : (
      <p className="text-sm text-ink/70" role="status">Getting ready…</p>
    );
  }
  if (state.phase === 'saving') {
    return (
      <div className="flex flex-col items-center gap-1 text-center" role="status" aria-live="polite">
        <p className="flex items-center gap-2 font-display text-lg font-medium">
          <span className="h-5 w-5 animate-spin rounded-full border-[3px] border-ink border-t-transparent" aria-hidden />
          Saving your card…
        </p>
        {state.slow && <p className="max-w-xs text-sm text-ink/75">Waiting for the network. Your card will save as soon as you’re back online.</p>}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2 text-center" role="alert">
      <p className="max-w-xs font-semibold text-toyred">{state.message}</p>
      {state.autoRetry ? (
        <p className="text-sm text-ink/70">Trying again shortly…</p>
      ) : (
        (state.kind === 'offline' || state.kind === 'unknown') && (
          <button type="button" className="btn-soft" onClick={onRetry}>
            Try again
          </button>
        )
      )}
    </div>
  );
}
