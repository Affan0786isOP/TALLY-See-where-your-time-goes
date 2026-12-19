import { defineConfig } from '@playwright/test';
import qa from './playwright.qa.config';

// Requestable observed-change regressions; separate from concurrent-write diagnostics.
export default defineConfig({
  ...qa,
  testMatch: /observed-(?:storage|public-theme|reset|backup-retry)\.spec\.ts$/,
  reporter: 'line',
});
