import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { historyH, sampleS } from '../fixtures/history';
import { SEED, expect, test, primaryNavigation } from './fixtures';

const NOW = new Date('2026-12-16T12:00:00+05:30');
let n = 0;
const make = (over: Partial<Session> = {}): Session => ({
  id: `d4000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
  studyDate: '2026-12-16', createdAt: 1, subject: 'Maths', minutes: 45, confidence: 3, ...over,
});

async function start(page: Page, sessions: Session[] = [], opts: { goal?: number; theme?: string; raw?: string } = {}) {
  await page.clock.setFixedTime(NOW);
  const value = opts.raw ?? JSON.stringify({ ...SEED, goalMinutes: opts.goal ?? 600, theme: opts.theme ?? 'light', sessions });
  await page.addInitScript(
    ([key, v]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, v); },
    ['tally.data', value] as const,
  );
  await page.goto('/#/history');
}
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!));
const rows = (page: Page) => page.getByRole('main').getByRole('listitem');
const days = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 });
const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('F2-01: days list newest first whatever the stored order', async ({ page }) => {
  await start(page, [
    make({ studyDate: '2026-12-10' }), make({ studyDate: '2026-12-16' }), make({ studyDate: '2026-12-13' }),
  ]);
  await expect(days(page)).toHaveText(['Today · 16 Dec 2026', '13 Dec 2026', '10 Dec 2026']);
  await expect(page.locator('main time').first()).toHaveAttribute('datetime', '2026-12-16');
});

test('F2-02: the later-created record is first within a day, with the day subtotal', async ({ page }) => {
  await start(page, [
    make({ subject: 'Maths', minutes: 45, createdAt: Date.parse('2026-12-16T09:00:00+05:30') }),
    make({ subject: 'Science', minutes: 30, createdAt: Date.parse('2026-12-16T11:00:00+05:30') }),
  ]);
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(0)).toContainText('Science');
  await expect(rows(page).nth(1)).toContainText('Maths');
  await expect(page.getByRole('main')).toContainText('1 h 15 min');
});

test('F2-03: identical date and creation instant keep the same ID order across reopens', async ({ page }) => {
  const a = make({ id: 'd4000000-0000-4000-8000-0000000000aa', createdAt: 7, subject: 'Alpha' });
  const b = make({ id: 'd4000000-0000-4000-8000-0000000000bb', createdAt: 7, subject: 'Beta' });
  await start(page, [b, a]);
  for (let open = 0; open < 3; open++) {
    await expect(rows(page)).toHaveCount(2);
    await expect(rows(page).nth(0)).toContainText('Alpha');
    await expect(rows(page).nth(1)).toContainText('Beta');
    await page.reload();
  }
});

test('F2-04: both records, the 90 min total and the 8 h goal survive a refresh', async ({ page }) => {
  await start(page, [make({ subject: 'Maths', minutes: 60 }), make({ subject: 'Science', minutes: 30, createdAt: 0 })], { goal: 480 });
  await page.reload();
  await expect(rows(page)).toHaveCount(2);
  await expect(page.getByRole('main')).toContainText('1 h 30 min');
  expect((await stored(page)).goalMinutes).toBe(480);
  await page.getByRole('button', { name: 'Add session' }).click();
  await expect(page.getByRole('dialog')).toContainText('This week · 1 h 30 min of 8 h');
});

test('NAV-06: refreshing History keeps the tab active and all four records, week and goal unchanged', async ({ page }) => {
  await start(page, historyH);
  const before = await stored(page);
  await page.reload();
  await expect((await primaryNavigation(page)).getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
  await expect(rows(page)).toHaveCount(4);
  await expect(page.getByText('4 sessions', { exact: true })).toBeVisible();
  expect(await stored(page)).toEqual(before);
  expect(before.goalMinutes).toBe(600);
  await page.getByRole('button', { name: 'Add session' }).click();
  await expect(page.getByRole('dialog')).toContainText('This week · 2 h 15 min of 10 h');
});

test('MOB-F2: sample S stays readable at the project width after a refresh', async ({ page }) => {
  await start(page, sampleS);
  await page.reload();
  await expect(rows(page)).toHaveCount(3);
  for (const text of ['Maths', 'Algebra', 'Confidence 4/5', 'English', 'Grammar', 'Science', 'Motion', 'Confidence 1/5']) {
    await expect(page.locator('.history-day').getByText(text, { exact: true }).first()).toBeVisible();
  }
  await expect(days(page)).toHaveText(['Today · 16 Dec 2026', '15 Dec 2026', '13 Dec 2026']);
  expect(await noOverflow(page)).toBe(true);
  if (page.viewportSize()!.width < 768) {
    // The fixed Add session dock must not cover the last row once scrolled to the end.
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const [dock, last] = await Promise.all([page.locator('.dock').boundingBox(), rows(page).last().boundingBox()]);
    expect(last!.y + last!.height).toBeLessThanOrEqual(dock!.y);
  }
});

test('F1-23: a 60-character subject and 120-character topic show in full without overlap or page overflow', async ({ page }) => {
  const subject = 'M'.repeat(60);
  const topic = 'W'.repeat(120);
  await start(page, [make({ subject, topic })]);
  const row = rows(page).first();
  await expect(row).toContainText(subject);
  await expect(row).toContainText(topic);
  expect(await noOverflow(page)).toBe(true);
  const [s, t, m, c] = await Promise.all([
    row.getByText(subject, { exact: true }).boundingBox(), row.getByText(topic, { exact: true }).boundingBox(),
    row.getByText('45 min', { exact: true }).boundingBox(), row.getByText('Confidence 3/5').boundingBox(),
  ]);
  const clear = (a: NonNullable<typeof s>, b: NonNullable<typeof s>) =>
    a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5 || a.y + a.height <= b.y + 0.5 || b.y + b.height <= a.y + 0.5;
  for (const [a, b] of [[s, t], [s, m], [s, c], [t, m], [t, c], [m, c]] as const) expect(clear(a!, b!)).toBe(true);
  const width = (await page.viewportSize())!.width;
  for (const box of [s, t, m, c]) expect(box!.x + box!.width).toBeLessThanOrEqual(width);
});

test('SEC-01/02/04: markup is shown literally after saving, and again after reopening', async ({ page }) => {
  const dialogs: string[] = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss(); });
  await start(page);
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Subject').fill('<b>Maths</b>');
  await page.getByLabel('Topic (optional)').fill('<img src=x onerror=alert(1)>');
  await page.getByRole('button', { name: '45 minutes' }).click();
  await page.getByRole('radio', { name: '3', exact: true }).check({ force: true });
  await page.getByRole('button', { name: 'Save session' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  const main = page.getByRole('main');
  for (const reopened of [false, true]) {
    if (reopened) await page.reload();
    await expect(main.locator('.history-subject').getByText('<b>Maths</b>', { exact: true })).toBeVisible();
    await expect(main.getByText('<img src=x onerror=alert(1)>', { exact: true })).toBeVisible();
    await expect(main.locator('b, img')).toHaveCount(0);
  }
  await page.waitForTimeout(100);
  expect(dialogs).toEqual([]);
});

test('empty history offers the first entry', async ({ page }) => {
  await start(page);
  await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Add your first session' }).click();
  await expect(page.getByRole('dialog', { name: 'Add session' })).toBeVisible();
});

test('a backup alone keeps empty History available without writing defaults', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tally.recovery', 'original backup'));
  await page.goto('/#/history');
  await expect(page.getByRole('status')).toContainText('recovery backup');
  await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
  expect(await page.evaluate(() => [localStorage.getItem('tally.data'), localStorage.getItem('tally.recovery')]))
    .toEqual([null, 'original backup']);
});

test('unreadable storage is reported as a failure, not as empty history', async ({ page }) => {
  await start(page, [], { raw: '{not json' });
  await expect(page.getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeVisible();
  await expect(page.getByText('No sessions yet')).toHaveCount(0);
  await expect(page.getByRole('status')).not.toBeEmpty();
});

for (const theme of ['light', 'dark']) {
  test(`axe: History has no violations in ${theme} theme with data, empty and failure states`, async ({ page }) => {
    await start(page, [...historyH, make({ subject: 'M'.repeat(60), topic: 'W'.repeat(120) })], { theme });
    await expect(rows(page)).toHaveCount(5);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.evaluate((value) => localStorage.setItem('tally.data', value), JSON.stringify({ ...SEED, theme }));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.evaluate(() => localStorage.setItem('tally.data', '{not json'));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
