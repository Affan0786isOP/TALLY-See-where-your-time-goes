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

// Capture structural overflow evidence only on assertion failure (no record text).
export async function describeHorizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const viewport = innerWidth;
    const root = document.documentElement;
    const nodes = [...document.querySelectorAll('body *')].flatMap(node => {
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height || (rect.right <= viewport + .5 && rect.left >= -.5 && node.scrollWidth <= node.clientWidth + 1)) return [];
      const style = getComputedStyle(node);
      return [{ tag: node.tagName, id: node.id, class: node.getAttribute('class'), left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), client: node.clientWidth, scroll: node.scrollWidth, display: style.display, position: style.position, minWidth: style.minWidth, overflowX: style.overflowX }];
    }).sort((a,b) => Math.max(b.right-viewport,b.scroll-b.client,-b.left)-Math.max(a.right-viewport,a.scroll-a.client,-a.left)).slice(0,25);
    return JSON.stringify({viewport,rootWidth:root.scrollWidth,nodes},null,2);
  });
}
