import { defineConfig } from '@playwright/test';
import qa from './playwright.qa.config';

const port = Number(process.env.PW_PORT ?? 4189);
const baseURL = `http://127.0.0.1:${port}`;

// The fixture is served by a dedicated local dev server, never the app build.
export default defineConfig({
  ...qa,
  testMatch: /focus-navigation\.qa\.ts$/,
  reporter: 'line',
  outputDir: 'test-results/focus-navigation',
  use: { ...qa.use, baseURL },
  webServer: {
    command: `node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${port} --strictPort`,
    url: `${baseURL}/tests/e2e/fixtures/focus-navigation.html`,
    reuseExistingServer: false,
  },
});
