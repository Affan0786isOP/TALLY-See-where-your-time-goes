import { test, expect, type Page } from '@playwright/test';

test.use({ timezoneId: 'Asia/Kolkata' });
const key = 'tally.data';
const backup = 'tally.recovery';
const noon = new Date('2026-12-19T12:00:00+05:30');
const card = (p: Page) => p.getByRole('region', { name: 'Study time comparison' });
const totals = (p: Page) => card(p).locator('.period-comparison__total');
const bars = (p: Page) => card(p).locator('.period-comparison__bar');
const raw = (p: Page) => p.evaluate(([k, b]) => [localStorage.getItem(k), localStorage.getItem(b)], [key, backup] as const);
const dates = (p: Page) => card(p).locator('time').evaluateAll(nodes => nodes.map(t => t.getAttribute('datetime')));
const row = (id: number, studyDate: string, minutes: number) => ({
  id: '00000000-0000-4000-8000-' + String(id).padStart(12, '0'),
  studyDate, createdAt: id, subject: 'Maths', topic: 'Algebra', minutes, confidence: 4,
});
const data = (sessions: ReturnType<typeof row>[]) =>
  JSON.stringify({ schemaVersion: 1, sessions, goalMinutes: 600, theme: 'system', exams: [], timer: null });

async function seed(page: Page, encoded: string, recovery: string | null = null, denyRecovery = false) {
  await page.addInitScript(({ key, backup, encoded, recovery, denyRecovery }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, encoded);
    if (recovery !== null && localStorage.getItem(backup) === null) localStorage.setItem(backup, recovery);
    if (denyRecovery) {
      const get = Storage.prototype.getItem;
      Storage.prototype.getItem = function (key) {
        if (this === localStorage && key === backup) throw new DOMException('Fixture denied', 'SecurityError');
        return get.call(this, key);
      };
    }
  }, { key, backup, encoded, recovery, denyRecovery });
}

async function add(page: Page, opts: { date?: string; minutes?: string; subject?: string; topic?: string } = {}) {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add session' });
  await dialog.getByLabel('Subject').fill(opts.subject ?? 'Maths');
  await dialog.getByLabel('Topic (optional)').fill(opts.topic ?? 'Algebra');
  if (opts.date) await dialog.getByLabel('Study date').fill(opts.date);
  await dialog.getByLabel('Minutes studied').fill(opts.minutes ?? '60');
  await dialog.getByRole('radio', { name: '4', exact: true }).check({ force: true });
  await dialog.getByRole('button', { name: 'Save session' }).click();
  await expect(dialog).toBeHidden();
}

async function unavailable(page: Page) {
  await expect(card(page)).toContainText('Comparison unavailable');
  await expect(totals(page)).toHaveText(['Records unavailable', 'Records unavailable']);
  await expect(card(page).locator('.period-comparison__change,[data-logged],.period-comparison__bar')).toHaveCount(0);
}

test('verified empty windows and same-looking saved sessions are handled without guessing provenance', async ({ page }) => {
  await page.clock.setFixedTime(noon);
  await page.goto('/#/dashboard');
  await expect(card(page)).toContainText('Saved sessions for this site in this browser profile');
  await expect(totals(page)).toHaveText([/no saved sessions/i, /no saved sessions/i]);
  expect(await dates(page)).toEqual(['2026-12-13', '2026-12-19', '2026-12-06', '2026-12-12']);
  expect(await raw(page)).toEqual([null, null]);
  const headings = await page.locator('main h2').allTextContents();
  const position = (pattern: RegExp) => headings.findIndex(text => pattern.test(text));
  expect(position(/study time by subject/i)).toBeGreaterThanOrEqual(0);
  expect(position(/study time comparison/i)).toBeGreaterThan(position(/study time by subject/i));
  expect(position(/your data/i)).toBeGreaterThan(position(/study time comparison/i));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(card(page).locator('a[href],button,input,select,textarea,[tabindex],[aria-live]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await expect(totals(page)).toHaveText([/^3\s*h$/i, /no saved sessions/i]);
  await add(page);
  await expect(totals(page)).toHaveText([/^4\s*h$/i, /no saved sessions/i]);
  await expect(bars(page)).toHaveCount(0);
  const before = await raw(page);
  const sessions = JSON.parse(before[0]!).sessions as ReturnType<typeof row>[];
  const matches = sessions.filter(s => s.subject === 'Maths' && s.topic === 'Algebra'
    && s.studyDate === '2026-12-19' && s.minutes === 60 && s.confidence === 4);
  expect(matches).toHaveLength(2);
  expect(new Set(matches.map(s => s.id)).size).toBe(2);
  await page.reload();
  await expect(totals(page)).toHaveText([/^4\s*h$/i, /no saved sessions/i]);
  expect(await raw(page)).toEqual(before);
});

for (const denied of [false, true]) {
  test('comparison stays unavailable across reload with recovery ' + (denied ? 'unreadable' : 'present'), async ({ page }) => {
    const encoded = data([row(1, '2026-12-19', 60), row(2, '2026-12-12', 30)]);
    await page.clock.setFixedTime(noon);
    await seed(page, encoded, denied ? null : 'fictional retained recovery', denied);
    await page.goto('/#/dashboard');
    await unavailable(page);
    await page.reload();
    await unavailable(page);
    if (denied) expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe(encoded);
    else expect(await raw(page)).toEqual([encoded, 'fictional retained recovery']);
  });
}

test('ordinary peer save suppresses stale comparison until reload', async ({ page, context }) => {
  await page.clock.setFixedTime(noon);
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await expect(totals(page)).toHaveText([/^3\s*h$/i, /no saved sessions/i]);
  const peer = await context.newPage();
  await peer.clock.setFixedTime(noon);
  await peer.goto('/#/dashboard');
  await add(peer, { date: '2026-12-12', minutes: '30', subject: 'Science', topic: 'Fictional notes' });
  const saved = await raw(peer);
  await unavailable(page);
  expect(await raw(page)).toEqual(saved);
  await page.reload();
  await expect(totals(page)).toHaveText([/^3\s*h$/i, /^30\s*min$/i]);
  await expect(bars(page)).toHaveCount(2);
  expect(await raw(page)).toEqual(saved);
  await peer.close();
});

test('local midnight rolls both windows without writing', async ({ page }) => {
  const encoded = data([row(1, '2026-12-19', 60), row(2, '2026-12-06', 30)]);
  await seed(page, encoded);
  await page.clock.install({ time: new Date('2026-12-19T23:55:00+05:30') });
  await page.goto('/#/dashboard');
  await expect(totals(page)).toHaveText([/^1\s*h$/i, /^30\s*min$/i]);
  await expect(bars(page)).toHaveCount(2);
  await page.clock.fastForward(6 * 60_000);
  await expect.poll(() => dates(page)).toEqual(['2026-12-14', '2026-12-20', '2026-12-07', '2026-12-13']);
  await expect(totals(page)).toHaveText([/^1\s*h$/i, /no saved sessions/i]);
  await expect(bars(page)).toHaveCount(0);
  expect(await raw(page)).toEqual([encoded, null]);
});

test('a failed same-tab save rechecks access instead of leaving verified totals visible', async ({ page }) => {
  await page.clock.setFixedTime(noon);
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await expect(totals(page)).toHaveText([/^3\s*h$/i, /no saved sessions/i]);
  const stored = await raw(page);
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add session' });
  await dialog.getByLabel('Subject').fill('Biology');
  await dialog.getByLabel('Minutes studied').fill('30');
  await dialog.getByRole('radio', { name: '4', exact: true }).check({ force: true });
  await page.evaluate(k => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (name) {
      if (this === localStorage && name === k) throw new DOMException('Fixture denied', 'SecurityError');
      return get.call(this, name);
    };
  }, key);
  await dialog.getByRole('button', { name: 'Save session' }).click();
  await expect(dialog).toBeVisible();
  // The modal makes main inert, so inspect the DOM without interactive roles.
  const comparison = page.locator('.period-comparison');
  await expect(comparison).toContainText('Comparison unavailable');
  await expect(comparison.locator('.period-comparison__total')).toHaveText(['Records unavailable', 'Records unavailable']);
  await page.reload();
  expect(await raw(page)).toEqual(stored);
  await expect(totals(page)).toHaveText([/^3\s*h$/i, /no saved sessions/i]);
});

const daily = (p: Page) => p.getByRole('region', { name: 'Daily study activity' });
const dailyCells = (p: Page) => daily(p).getByRole('listitem');
const dailyDate = (p: Page, date: string) => daily(p).locator('li').filter({ has: p.locator(`time[datetime="${date}"]`) });

test('daily activity opens by keyboard, maps verified dates, and redraws only after a successful save', async ({ page }) => {
  await page.clock.setFixedTime(noon);
  await page.goto('/#/dashboard');
  const trigger = daily(page).locator('summary');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(daily(page)).toContainText('No saved sessions in these 14 days');
  await expect(dailyCells(page)).toHaveCount(0);
  expect(await raw(page)).toEqual([null, null]);
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await expect(dailyCells(page)).toHaveCount(14);
  await expect(dailyDate(page, '2026-12-19')).toContainText('1 h');
  await expect(dailyDate(page, '2026-12-06')).toContainText('No logs');
  await add(page, { minutes: '70' });
  await expect(dailyDate(page, '2026-12-19')).toContainText('2 h 10 min');
  await expect(dailyDate(page, '2026-12-19')).toHaveAttribute('data-level', '4');
  for (const name of ['Previous 7 days', 'Last 7 days']) {
    await expect(daily(page).getByRole('region', { name, exact: true }).getByRole('listitem')).toHaveCount(7);
  }
  const before = await raw(page);
  await trigger.focus();
  await page.keyboard.press('Space');
  await expect(dailyCells(page)).toHaveCount(0);
  expect(await raw(page)).toEqual(before);
});

test('visible activity clears when an ordinary peer save invalidates the snapshot', async ({ page, context }) => {
  await page.clock.setFixedTime(noon);
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await daily(page).locator('summary').click();
  await expect(dailyCells(page)).toHaveCount(14);
  const peer = await context.newPage();
  await peer.clock.setFixedTime(noon);
  await peer.goto('/#/dashboard');
  await add(peer, { date: '2026-12-12', minutes: '30', subject: 'Science' });
  await expect(daily(page)).toContainText('Daily study activity unavailable');
  await expect(dailyCells(page)).toHaveCount(0);
  expect(await raw(page)).toEqual(await raw(peer));
  await page.reload();
  await daily(page).locator('summary').click();
  await expect(dailyDate(page, '2026-12-12')).toContainText('30 min');
  await peer.close();
});

test('visible activity is readable at enlarged text and follows the local midnight without writing', async ({ page }) => {
  const encoded = data([row(1, '2026-12-19', 60), row(2, '2026-12-06', 30)]);
  await seed(page, encoded);
  await page.clock.install({ time: new Date('2026-12-19T23:55:00+05:30') });
  await page.goto('/#/dashboard');
  await daily(page).locator('summary').click();
  await expect(dailyDate(page, '2026-12-06')).toContainText('30 min');
  await page.addStyleTag({ content: 'html { font-size: 200%; } .daily-study-activity { font-size: 1rem; }' });
  expect(await daily(page).evaluate(el => getComputedStyle(el).fontSize)).toBe('32px');
  expect(await daily(page).evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.clock.fastForward(6 * 60_000);
  await expect(dailyDate(page, '2026-12-06')).toHaveCount(0);
  await expect(dailyDate(page, '2026-12-20')).toContainText('No logs');
  await expect(dailyCells(page)).toHaveCount(14);
  expect(await raw(page)).toEqual([encoded, null]);
});
