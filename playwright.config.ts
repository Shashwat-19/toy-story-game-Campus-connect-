import { defineConfig, devices } from '@playwright/test';

/**
 * Run with `npm run test:e2e`, which starts the Firestore + Auth emulators
 * around Playwright. The app is built with VITE_USE_EMULATORS=true.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  globalSetup: './tests/e2e/global-setup.ts',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    // Chromium's built-in fake camera (a moving test pattern), allowed without a prompt.
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
    permissions: ['camera'],
  },
  webServer: {
    command: 'npx vite build && npx vite preview --port 4173 --strictPort',
    env: { VITE_USE_EMULATORS: 'true', VITE_PUBLIC_BASE_URL: '' },
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'mobile',
      testIgnore: /kiosk\.spec/,
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, browserName: 'chromium' },
    },
    {
      name: 'kiosk',
      testMatch: /kiosk\.spec/,
      use: { browserName: 'chromium', viewport: { width: 1280, height: 800 }, hasTouch: true },
    },
  ],
});
