import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AnimatedBackground } from './components/AnimatedBackground';
import { SessionProvider } from './hooks/useSession';
import { Flow } from './pages/Flow';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AnimatedBackground />
        <Routes>
          <Route
            path="*"
            element={
              <SessionProvider>
                <Flow />
              </SessionProvider>
            }
          />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}
