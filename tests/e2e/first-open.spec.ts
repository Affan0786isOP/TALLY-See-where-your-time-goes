import { openData } from './openData';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { sampleS } from '../fixtures/history';
import { expect, SEED, test } from './fixtures';

const NOW = new Date('2026-12-16T12:00:00+05:30');
const sample = (page: Page) => page.getByRole('button', { name: 'Load sample data', exact: true });
const clear = (page: Page) => page.getByRole('main').getByRole('button', { name: 'Clear all data', exact: true });
const dialog = (page: Page) => page.getByRole('dialog');
const raw = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));
const bar = (page: Page) => page.getByRole('main').getByRole('progressbar', { name: 'Weekly goal progress' });

async function start(page: Page, data: object | null = null) {
  await page.clock.setFixedTime(NOW);
  const value = data && JSON.stringify({ ...SEED, ...data });
  await page.addInitScript(v => {
    if (v && !sessionStorage.seeded) { sessionStorage.seeded = '1'; localStorage.setItem('tally.data', v); }
  }, value);
  await page.goto('/#/dashboard');
}

test('UX-01/02: a first visit offers the clearly fictional sample and no data', async ({ page }) => {
  await start(page);
  await openData(page);
  await expect(sample(page)).toBeEnabled();
  await expect(page.getByRole('main')).toContainText(/fictional/i);
  await expect(bar(page)).toHaveAttribute('aria-valuenow', '0');
  expect(await raw(page)).toBeNull();
});

test('UX-03/05: one click loads the sample, then the button is disabled with a reason', async ({ page }) => {
  await start(page);
  await openData(page);
  await sample(page).click();
  await expect(bar(page)).toHaveAttribute('aria-valuenow', '180');
  await expect(page.getByRole('main')).toContainText('30%');
  await expect(page.getByRole('region', { name: 'Weakest subject' })).toContainText('Science');
  await expect(page.getByRole('status')).toContainText(/fictional sample data loaded/i);
  await expect(page.getByRole('heading', { name: 'Your week' })).toBeFocused();
  expect(JSON.parse((await raw(page))!).sessions).toHaveLength(3);
  await openData(page);
  await expect(sample(page)).toBeDisabled();
  await expect(sample(page)).toHaveAccessibleDescription(/only with no sessions/i);
});

test('UX-06/13: existing sessions or a changed goal disable the sample with an explanation', async ({ page }) => {
  await start(page, { sessions: sampleS });
  await openData(page);
  await expect(sample(page)).toBeDisabled();
  await expect(sample(page)).toHaveAccessibleDescription(/default 10-hour goal/i);
});

test('UX-13: a changed weekly goal alone disables the sample', async ({ page }) => {
  await start(page, { goalMinutes: 480 });
  await openData(page);
  await expect(sample(page)).toBeDisabled();
});

test('UX-14a: a chosen theme alone does not block the sample', async ({ page }) => {
  await start(page, { theme: 'dark' });
  await openData(page);
  await expect(sample(page)).toBeEnabled();
});

test('UX-08: Cancel and Escape leave everything unchanged and return focus', async ({ page }) => {
  await start(page, { sessions: sampleS, goalMinutes: 480 });
  const before = await raw(page);
  await openData(page);
  await clear(page).click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole('main')).toHaveAttribute('inert', '');
  await dialog(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(clear(page)).toBeFocused();
  await openData(page);
  await clear(page).click();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('main')).not.toHaveAttribute('inert', '');
  expect(await raw(page)).toBe(before);
});

test('UX-09/10: confirming clears everything, restores 10 hours and survives a refresh', async ({ page }) => {
  await start(page, { sessions: sampleS, goalMinutes: 480, theme: 'dark' });
  await openData(page);
  await clear(page).click();
  await dialog(page).getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText(/all data cleared/i);
  await expect(bar(page)).toHaveAttribute('aria-valuenow', '0');
  await openData(page);
  await expect(sample(page)).toBeEnabled();
  await page.reload();
  await expect(bar(page)).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByRole('main')).toContainText('10');
  await openData(page);
  await expect(sample(page)).toBeEnabled();
  expect((JSON.parse((await raw(page)) ?? 'null') ?? SEED).sessions).toEqual([]);
});

test('UX-11: a History filter from before a reset does not hide the next sample', async ({ page }) => {
  await start(page, { sessions: sampleS });
  await page.goto('/#/history');
  await page.getByLabel('Search subject or topic').fill('zzz-no-match');
  await page.goto('/#/dashboard');
  await openData(page);
  await clear(page).click();
  await dialog(page).getByRole('button', { name: 'Clear all data', exact: true }).click();
  await openData(page);
  await sample(page).click();
  await page.goto('/#/history');
  await expect(page.getByLabel('Search subject or topic')).toHaveValue('');
  await expect(page.getByRole('main')).toContainText('Science');
});

test('SD2/UX-07: sample dates stay relative to the day it was loaded', async ({ page }) => {
  await start(page);
  await openData(page);
  await sample(page).click();
  await expect(page.getByRole('main')).toContainText('Science for 3 days');
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00+05:30'));
  await page.reload();
  await expect(page.getByRole('main')).toContainText('Science for 4 days');
});

for (const theme of ['light', 'dark']) {
  test(`axe: first-open, sample and reset dialog have no violations in ${theme}`, async ({ page }) => {
    await start(page, { theme });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await openData(page);
    await sample(page).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await openData(page);
    await clear(page).click();
    await expect(dialog(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test('layout: the controls never overflow the viewport', async ({ page }) => {
  await start(page);
  await openData(page);
  await expect(sample(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await clear(page).click();
  await expect(dialog(page)).toBeVisible();
  const box = await dialog(page).boundingBox();
  const viewport = page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
});
