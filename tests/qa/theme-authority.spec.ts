import { expect, test, type Page } from '@playwright/test';

const entry = '/tests/qa/theme-authority-fixture.html';
const legacy = { primary: '{"schemaVersion":1,"theme":"dark","sessions":[]}', recovery: 'synthetic legacy sentinel' };

test.beforeEach(async ({ context }) => {
  await context.addInitScript(legacy => {
    const get = Storage.prototype.getItem;
    const put = Storage.prototype.setItem;
    const remove = Storage.prototype.removeItem;
    const pair = [['tally.data', legacy.primary], ['tally.recovery', legacy.recovery]] as const;
    for (const [key, value] of pair) if (get.call(localStorage, key) === null) put.call(localStorage, key, value);
    window.qaThemeLegacyTouches = [];
    const check = (key: string) => {
      if (key !== 'tally.data' && key !== 'tally.recovery') return;
      window.qaThemeLegacyTouches.push(key);
      throw new Error('The synthetic authority theme cannot access legacy keys.');
    };
    Storage.prototype.getItem = function(key) { check(key); return get.call(this, key); };
    Storage.prototype.setItem = function(key, value) { check(key); return put.call(this, key, value); };
    Storage.prototype.removeItem = function(key) { check(key); return remove.call(this, key); };
    Storage.prototype.clear = function() { throw new Error('The synthetic authority theme cannot clear the origin.'); };
  }, legacy);
});

async function open(page: Page, query = '') {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto(entry + query);
  await expect(page.getByRole('button', { name: 'Dark' })).toBeEnabled();
}
async function seed(page: Page) {
  await open(page);
  expect((await page.evaluate(() => window.tallyQaThemeAuthority.seed())).status).toBe('committed');
}
const status = (p: Page) => p.getByRole('status');
const durable = (p: Page) => p.evaluate(() => window.tallyQaThemeAuthority.read());
async function chrome(page: Page, theme: 'light' | 'dark') {
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', theme === 'dark' ? '#191817' : '#F7F5F1');
}
async function untouched(page: Page) {
  expect(await page.evaluate(() => ({
    touches: window.qaThemeLegacyTouches,
    primary: localStorage['tally.data'],
    recovery: localStorage['tally.recovery'],
  }))).toEqual({ ...legacy, touches: [] });
}

test('pre-module System chrome then bounded confirmed preference; route stays in same authority', async ({ page, context }) => {
  await seed(page);
  const cold = await context.newPage();
  await cold.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await cold.goto(entry + '?hold-module#home');
  await expect(cold.locator('html')).toHaveAttribute('data-qa-module-gate', 'ready');
  await chrome(cold, 'light');
  await expect(status(cold)).toContainText('Using System while checking saved theme');
  await expect(cold.getByRole('button', { name: 'Dark' })).toBeDisabled();
  await cold.evaluate(() => dispatchEvent(new Event('tally-qa-load-module')));
  await expect(status(cold)).toHaveText('Saved theme verified.');
  await chrome(cold, 'dark');
  await cold.getByRole('link', { name: 'Study' }).click();
  await chrome(cold, 'dark');
  await untouched(cold);
});

test('confirmed System save changes only preference and follows subsequent OS change without writing', async ({ page }) => {
  await seed(page);
  await open(page);
  const before = await durable(page);
  if (before.status !== 'committed') throw new Error('Missing initial state');
  await page.getByRole('button', { name: 'System' }).click();
  await expect(status(page)).toHaveText('Saved theme verified.');
  const after = await durable(page);
  expect(after).toMatchObject({ status: 'committed', value: {
    stamp: { revision: 1 }, data: { ...before.value.data, theme: 'system' },
    receipts: [{ effect: 'set-theme', before: { revision: 0 }, after: { revision: 1 } }],
  } });
  await chrome(page, 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await chrome(page, 'dark');
  expect(await durable(page)).toEqual(after);
  await untouched(page);
});

test('peer stale or aborted write remains visibly transient and does not replace data', async ({ page, context }) => {
  await seed(page);
  await open(page);
  const peer = await context.newPage();
  await open(peer);
  await peer.getByRole('button', { name: 'Light' }).click();
  await expect(peer.getByRole('button', { name: 'Light' })).toBeEnabled();
  const saved = await durable(peer);
  expect(saved).toMatchObject({ status: 'committed', value: { data: { theme: 'light' }, stamp: { revision: 1 } } });
  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(status(page)).toHaveText('This theme is only shown here; it was not saved.');
  await chrome(page, 'dark');
  expect(await durable(peer)).toEqual(saved);
  await page.reload();
  await expect(status(page)).toHaveText('Saved theme verified.');
  await chrome(page, 'light');
  await page.evaluate(() => window.tallyQaThemeAuthority.abortNext());
  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(status(page)).toHaveText('This theme is only shown here; it was not saved.');
  await chrome(page, 'dark');
  expect(await durable(peer)).toEqual(saved);
  await untouched(page);
});

test('deadline holds System even after late durable read; local choice never dispatches a write', async ({ page }) => {
  await seed(page);
  await open(page, '?read-timeout');
  await expect(status(page)).toHaveText('Saved theme unavailable. Using System.');
  await chrome(page, 'light');
  await page.waitForFunction(() => window.tallyQaThemeAuthority.lateReturned());
  await chrome(page, 'light');
  await page.getByRole('button', { name: 'Light' }).click();
  await expect(status(page)).toHaveText('This theme is only shown here; it was not saved.');
  expect(await durable(page)).toMatchObject({ status: 'committed', value: { stamp: { revision: 0 }, data: { theme: 'dark' }, receipts: [] } });
  await untouched(page);
});
