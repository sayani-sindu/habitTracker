import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:4317',
    browserName: 'webkit',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    timezoneId: 'Asia/Kolkata',
    locale: 'en-GB',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'npx vite --port 4317 --strictPort',
    url: 'http://localhost:4317',
    reuseExistingServer: false,
    // Answered by e2e/fakeServer.ts. Tests never reach a real project.
    env: { VITE_SUPABASE_URL: 'http://supabase.test', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' },
  },
});
