import { afterEach, vi } from 'vitest';

if (typeof window !== 'undefined') {
  const { MotionGlobalConfig } = await import('framer-motion');
  const { cleanup } = await import('@testing-library/react');
  MotionGlobalConfig.skipAnimations = true;
  (globalThis as { reducedMotion?: boolean }).reducedMotion = false;
  window.matchMedia = vi.fn((query: string) => ({
    matches: query.includes('prefers-reduced-motion') && Boolean((globalThis as { reducedMotion?: boolean }).reducedMotion),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    (globalThis as { reducedMotion?: boolean }).reducedMotion = false;
  });
}
