import { MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useParams } from 'react-router-dom';
import { AnimatedBackground } from './components/AnimatedBackground';
import { EventConfigProvider } from './hooks/useEventConfig';
import { SessionProvider } from './hooks/useSession';
import { Flow } from './pages/Flow';

const CardPage = lazy(() => import('./pages/CardPage'));
const Gallery = lazy(() => import('./pages/Gallery'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

/** Remount per card id so each card starts from a fresh loading state. */
function CardPageKeyed() {
  const { cardId = '' } = useParams();
  return <CardPage key={cardId} />;
}

function Loading() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-ink border-t-transparent" aria-label="Loading" />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <EventConfigProvider>
        <BrowserRouter>
          <AnimatedBackground />
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/card/:cardId" element={<CardPageKeyed />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route
                path="*"
                element={
                  <SessionProvider>
                    <Flow />
                  </SessionProvider>
                }
              />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </EventConfigProvider>
    </MotionConfig>
  );
}
