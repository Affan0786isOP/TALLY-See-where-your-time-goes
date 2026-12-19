import { defineConfig } from '@playwright/test';
import qa from './playwright.qa.config';

const port = Number(process.env.PW_PORT ?? 4191);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  ...qa,
  testMatch: /period-comparison\.qa\.ts$/,
  reporter: 'line',
  outputDir: 'test-results/period-comparison',
  use: { ...qa.use, baseURL, reducedMotion: 'reduce' },
  webServer: {
    // Only the opt-in test run serves the browser fixture from the dev tree.
    command: `node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${port} --strictPort`,
    url: `${baseURL}/tests/e2e/fixtures/period-comparison.html`,
    reuseExistingServer: false,
  },
});
