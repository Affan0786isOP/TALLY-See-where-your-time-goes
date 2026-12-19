import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';
import { getChromiumLaunchOptions } from '../../playwright.config';

const port = Number(process.env.TALLY_OFFLINE_QA_PORT ?? 4217);
const baseURL = `http://127.0.0.1:${port}`;
const launchOptions = getChromiumLaunchOptions();

export default defineConfig({
  testDir: '.',
  testMatch: 'offline-assurance.spec.ts',
  outputDir: '../../test-results/offline-assurance',
  reporter: 'list',
  workers: 1,
  retries: 0,
  use: { baseURL, timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce' },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], ...(launchOptions ? { launchOptions } : {}) } },
    { name: 'chromium-mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, ...(launchOptions ? { launchOptions } : {}) } },
    { name: 'firefox-desktop', use: devices['Desktop Firefox'] },
    { name: 'webkit-desktop', use: devices['Desktop Safari'] },
  ],
  webServer: {
    cwd: fileURLToPath(new URL("../../", import.meta.url)),
    command: `node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
