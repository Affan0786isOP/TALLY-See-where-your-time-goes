import { env } from 'node:process';
import { defineConfig, devices } from '@playwright/test';

const port = Number(env.PW_PORT ?? 4227);
const baseURL = `http://127.0.0.1:${port}`;
const executablePath = env.PW_CHROME_PATH?.trim();

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /history-performance\.qa\.ts$/,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  reporter: 'list',
  outputDir: 'test-results/history-performance',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 320, height: 640 },
    screen: { width: 320, height: 640 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
    timezoneId: 'Asia/Kolkata',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    baseURL,
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  webServer: {
    // Serve the pre-built output without rebuilding during a measurement.
    command: `node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
