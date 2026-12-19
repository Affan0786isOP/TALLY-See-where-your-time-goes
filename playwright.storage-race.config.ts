import { defineConfig } from '@playwright/test';
import base, { getChromiumLaunchOptions } from './playwright.config';

const chromiumLaunchOptions = getChromiumLaunchOptions();
const engines = ['chromium', 'firefox', 'webkit'] as const;

export default defineConfig({
  ...base,
  testDir: './tests/qa',
  testMatch: 'tally-storage-race.spec.ts',
  retries: 0,
  workers: 1,
  reporter: [['line']],
  projects: engines.map((browserName) => ({
    name: browserName,
    use: {
      browserName,
      viewport: { width: 1280, height: 720 },
      ...(browserName === 'chromium' && chromiumLaunchOptions ? { launchOptions: chromiumLaunchOptions } : {}),
    },
  })),
});
