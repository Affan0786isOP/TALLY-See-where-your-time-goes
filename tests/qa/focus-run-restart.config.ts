import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: ['focus-run-restart.spec.ts', 'focus-pending-review.spec.ts'],
  retries: 0,
  workers: 1,
  reporter: [['line']],
  projects: [{ name: 'chromium-focus-restart', use: { browserName: 'chromium' } }],
});
