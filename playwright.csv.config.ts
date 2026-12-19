import { defineConfig } from '@playwright/test';
import qa from './playwright.qa.config';

// Keep the normal QA suite unchanged. Cross-browser CSV regression can be run
// separately without enabling the intentionally diagnostic storage spikes.
export default defineConfig({
  ...qa,
  testMatch: /(?:dashboard|history)-csv\.spec\.ts$/,
  reporter: 'line',
});
