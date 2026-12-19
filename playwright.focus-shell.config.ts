import { defineConfig } from '@playwright/test';
import qa from './playwright.qa.config';

const port = Number(process.env.PW_PORT ?? 4190);
const baseURL = `http://127.0.0.1:${port}`;

// Only this configuration serves the shell fixture from the dev tree.
export default defineConfig({
  ...qa,
  testMatch: /focus-shell\.qa\.ts$/,
  reporter: 'line',
  outputDir: 'test-results/focus-shell',
  use: { ...qa.use, baseURL },
  webServer: {
    command: `node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${port} --strictPort`,
    url: `${baseURL}/tests/e2e/fixtures/focus-shell.html`,
    reuseExistingServer: false,
  },
});
