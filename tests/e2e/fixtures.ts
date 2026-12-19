import { test as base, expect, type Page } from '@playwright/test';

// Observers register before any page script runs; any console.error, pageerror,
// window error or unhandled rejection fails the test at teardown (no allowlist, 6B).
export async function observeErrors(page: Page, problems: string[]) {
  const assets = new Set(['script', 'stylesheet', 'font', 'image']);
  page.on('response', response => {
    if (assets.has(response.request().resourceType()) && response.status() >= 400) {
      problems.push(`Asset HTTP ${response.status()}: ${response.url()}`);
    }
  });
  page.on('requestfailed', request => {
    if (assets.has(request.resourceType())) problems.push(`Asset failed: ${request.url()} ${request.failure()?.errorText}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  await page.addInitScript(() => {
    addEventListener('error', (event) => console.error(`window error: ${event.message}`));
    addEventListener('unhandledrejection', (event) => console.error(`unhandledrejection: ${String(event.reason)}`));
  });
}

export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      await observeErrors(page, problems);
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

export async function primaryNavigation(page: Page) {
  const menu = page.getByRole('button', { name: 'Open navigation' });
  await page.getByRole('banner').waitFor();
  if (await menu.isVisible()) await menu.click();
  return page.getByRole('navigation', { name: 'Primary' });
}

export async function followTab(page: Page, name: string) {
  const nav = await primaryNavigation(page);
  await nav.getByRole('link', { name, exact: true }).click();
}
