import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // `npm run clips` films the app for the website.
  testMatch: process.env.SHOTS ? '*.shots.ts' : '*.spec.ts',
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
    // A separate production build, so tests can run while `npm run dev` is open.
    command: 'npx vite build --outDir node_modules/.e2e --emptyOutDir && npx vite preview --outDir node_modules/.e2e --port 4317 --strictPort',
    url: 'http://localhost:4317',
    reuseExistingServer: false,
    // Answered by e2e/fakeServer.ts. Tests never reach a real project.
    env: { E2E: '1', VITE_SUPABASE_URL: 'http://supabase.test', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' },
  },
});
