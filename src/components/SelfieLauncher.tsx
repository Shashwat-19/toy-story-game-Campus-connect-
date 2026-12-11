import { lazy, Suspense, useState } from 'react';
import type { CardData } from '../services/cardGenerator';
import { cameraSupported } from '../vision/camera';

// The booth (and MediaPipe behind it) loads only when someone asks for a selfie.
const SelfieBooth = lazy(() => import('./SelfieBooth'));

/** "Make a toy selfie" button that opens the camera booth. Hidden where there's no camera API. */
export function SelfieLauncher({ data, shareUrl, className = '' }: { data: CardData; shareUrl: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!cameraSupported()) return null;
  return (
    <>
      <button type="button" className={`btn-soft w-full ${className}`} onClick={() => setOpen(true)}>
        <span aria-hidden>📸</span> Make a toy selfie
      </button>
      {open && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 grid place-items-center bg-cream/95 font-display text-xl" role="status">
              Opening the toy mirror…
            </div>
          }
        >
          <SelfieBooth data={data} shareUrl={shareUrl} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
