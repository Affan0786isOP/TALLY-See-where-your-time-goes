import { test as base, expect } from '@playwright/test';

// Observers register before any page script runs; any console.error, pageerror,
// window error or unhandled rejection fails the test at teardown (no allowlist, 6B).
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') problems.push(`console.error: ${msg.text()}`);
      });
      page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
      await page.addInitScript(() => {
        addEventListener('error', (event) => console.error(`window error: ${event.message}`));
        addEventListener('unhandledrejection', (event) => console.error(`unhandledrejection: ${String(event.reason)}`));
      });
      await use(problems);
      expect(problems, 'browser errors during test').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const SEED = {
  schemaVersion: 1,
  sessions: [],
  goalMinutes: 600,
  theme: 'system',
  exams: [],
  timer: null,
};
