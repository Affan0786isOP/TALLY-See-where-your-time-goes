import { defineConfig } from '@playwright/test';
import qa from './playwright.qa.config';

const port = Number(process.env.PW_PORT ?? 4196);
const baseURL = `http://127.0.0.1:${port}`;
const fixture = '/tests/e2e/fixtures/focus-candidate.html';

export default defineConfig({
  ...qa,
  testMatch: /focus-candidate\.qa\.ts$/,
  reporter: 'line',
  outputDir: 'test-results/focus-candidate',
  use: { ...qa.use, baseURL },
  webServer: {
    command: `node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL + fixture,
    reuseExistingServer: false,
  },
});
