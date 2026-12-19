import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const port = Number(process.env.PW_PORT ?? 4248);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  ...base,
  testMatch: /study-return-recap\.qa\.ts$/,
  reporter: 'line',
  workers: 1,
  outputDir: 'test-results/study-return-recap',
  use: { ...base.use, baseURL, reducedMotion: 'reduce' },
  webServer: {
    command: `node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${port} --strictPort`,
    url: `${baseURL}/tests/fixtures/study-return-recap/`,
    reuseExistingServer: false,
  },
});
