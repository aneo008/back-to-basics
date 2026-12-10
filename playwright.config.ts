import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Cloud dev containers ship Chromium here; elsewhere Playwright's own browser is used.
const LOCAL_CHROMIUM = '/opt/pw-browsers/chromium';

export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: 'http://localhost:4173/back-to-basics/',
    viewport: { width: 360, height: 640 },
    launchOptions: existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {},
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/back-to-basics/',
    reuseExistingServer: true,
  },
});
