import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { followTab } from './fixtures';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first();
const original = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));
const selection = (page: Page) => page.evaluate(() => localStorage.getItem('tally.profile.selected'));
const databaseNames = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map(db => db.name));
const resetMarker = JSON.stringify({ schemaVersion: 1, resetPending: { schemaVersion: 1, minWriter: '1.4' } });
const setPendingReset = (page: Page) => page.evaluate(raw => localStorage.setItem('tally.focus', raw), resetMarker);

async function openOriginalProfileControls(page: Page) {
  await page.goto('/#/dashboard');
  await button(page, 'Load sample data').click();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('30%');
  const raw = await original(page);
  expect(raw).toBeTruthy();
  await page.getByText('Local profiles', { exact: true }).click();
  return raw;
}

async function prepare(page: Page) {
  const raw = await openOriginalProfileControls(page);
  await button(page, 'Review local copy').click();
  await expect(button(page, 'Create separate copy')).toBeVisible();
  return raw;
}

async function expectPendingResetPreserved(page: Page, raw: string | null) {
  const notice = page.getByRole('region', { name: 'Local profiles', exact: true }).locator('[aria-live="polite"]');
  await expect(notice).toHaveText(/reset|could not|not confirmed/i);
  expect(await selection(page)).toBeNull();
  expect(await original(page)).toBe(raw);
  expect(await page.evaluate(() => localStorage.getItem('tally.focus'))).toBe(resetMarker);
}

test('expanded profile preview fits the viewport and passes accessibility checks', async ({ page }) => {
  await prepare(page);
  await page.getByText('Saved sessions (3)', { exact: true }).click();
  await expect(page.getByRole('region', { name: 'Local profiles' })).toContainText('Algebra');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const audit = await new AxeBuilder({ page }).include('.data-controls').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
});

test('review, select, edit, reload, reset and return preserve the original data', async ({ page }) => {
  const raw = await prepare(page);
  await page.getByText('Saved sessions (3)', { exact: true }).click();
  await expect(page.getByRole('region', { name: 'Local profiles' })).toContainText('Algebra');
  await button(page, 'Create separate copy').click();
  await expect(button(page, 'Use separate profile')).toBeVisible();
  expect(await selection(page)).toBeNull();
  await button(page, 'Use separate profile').click();
  await expect(page.getByText('Local profiles · Separate copy', { exact: true })).toBeVisible();
  expect(await selection(page)).toBeTruthy();
  await button(page, 'Edit goal').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Hours').fill('5');
  await button(page, 'Save goal').click();
  await expect(dialog).toBeHidden();
  await page.reload();
  const week = page.getByRole('region', { name: 'Your week' });
  await expect(week).toContainText('60%');
  expect(await original(page)).toBe(raw);
  await button(page, 'Clear all data').click();
  await expect(dialog).toContainText('3 sessions');
  await dialog.getByRole('button', { name: 'Clear all data' }).click();
  await expect(week).toContainText('10 hours short');
  expect(await original(page)).toBe(raw);
  await button(page, 'Load sample data').click();
  await expect(week).toContainText('30%');
  await page.getByText('Local profiles · Separate copy', { exact: true }).click();
  await button(page, 'Return to original profile').click();
  await expect(page.getByText('Local profiles', { exact: true })).toBeVisible();
  expect(await selection(page)).toBeNull();
  expect(await original(page)).toBe(raw);
});

test('a changed source cannot be copied from an old preview', async ({ page, context }) => {
  const raw = await prepare(page);
  const peer = await context.newPage();
  await peer.goto('/#/dashboard');
  await peer.evaluate(value => localStorage.setItem('tally.data', value + ' '), raw);
  await button(page, 'Create separate copy').click();
  await expect(page.getByText(/Copy not confirmed/)).toBeVisible();
  expect(await selection(page)).toBeNull();
  expect(await original(page)).toBe(raw + ' ');
  expect(await databaseNames(page)).not.toContain('tally.profile.v2');
});

test('a denied legacy timer read blocks copying without creating a profile', async ({ page }) => {
  const raw = await openOriginalProfileControls(page);
  await page.evaluate(() => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key === 'tally.focus') throw new DOMException('Denied', 'SecurityError');
      return get.call(this, key);
    };
  });
  await button(page, 'Review local copy').click();
  await expect(page.getByText(/unfinished timer or reset/)).toBeVisible();
  await expect(button(page, 'Create separate copy')).toHaveCount(0);
  expect(await selection(page)).toBeNull();
  expect(await original(page)).toBe(raw);
  expect(await databaseNames(page)).not.toContain('tally.profile.v2');
});

test('a pending legacy reset blocks the first copy preview', async ({ page }) => {
  const raw = await openOriginalProfileControls(page);
  await setPendingReset(page);
  await button(page, 'Review local copy').click();
  await expectPendingResetPreserved(page, raw);
  await expect(button(page, 'Create separate copy')).toHaveCount(0);
  expect(await databaseNames(page)).not.toContain('tally.profile.v2');
});

test('a pending legacy reset arriving after preview blocks copy creation', async ({ page }) => {
  const raw = await prepare(page);
  await setPendingReset(page);
  await button(page, 'Create separate copy').click();
  await expectPendingResetPreserved(page, raw);
  await expect(button(page, 'Use separate profile')).toHaveCount(0);
  expect(await databaseNames(page)).not.toContain('tally.profile.v2');
});

test('a pending legacy reset arriving after copy creation blocks first activation', async ({ page }) => {
  const raw = await prepare(page);
  await button(page, 'Create separate copy').click();
  await expect(button(page, 'Use separate profile')).toBeVisible();
  expect(await selection(page)).toBeNull();
  await setPendingReset(page);
  await button(page, 'Use separate profile').click();
  await expectPendingResetPreserved(page, raw);
  expect(await databaseNames(page)).toContain('tally.profile.v2');

  await page.reload();
  await page.getByText('Local profiles', { exact: true }).click();
  await button(page, 'Review local copy').click();
  await expectPendingResetPreserved(page, raw);
  await expect(button(page, 'Use separate profile')).toHaveCount(0);
});

test('a losing tab keeps its draft and cannot overwrite the winning profile', async ({ page, context }) => {
  const raw = await prepare(page);
  await button(page, 'Create separate copy').click();
  await button(page, 'Use separate profile').click();
  await expect(page.getByText('Local profiles · Separate copy', { exact: true })).toBeVisible();
  const peer = await context.newPage();
  await peer.goto('/#/dashboard');
  const form = page.getByRole('dialog');
  await button(page, 'Add session').click();
  await form.getByLabel('Subject').fill('Fictional draft');
  await form.getByLabel('Minutes studied').fill('30');
  await form.getByRole('radio', { name: '3', exact: true }).check({ force: true });
  await button(peer, 'Edit goal').click();
  await peer.getByRole('dialog').getByLabel('Hours').fill('5');
  await button(peer, 'Save goal').click();
  await expect(peer.getByRole('dialog')).toBeHidden();
  await button(page, 'Save session').click();
  await expect(form.getByLabel('Subject')).toHaveValue('Fictional draft');
  await expect(form.getByLabel('Minutes studied')).toHaveValue('30');
  await peer.reload();
  await expect(peer.getByRole('region', { name: 'Your week' })).toContainText('60%');
  await expect(peer.getByText('Fictional draft')).toHaveCount(0);
  expect(await original(peer)).toBe(raw);
});

test.describe('selected profile writers', () => {
  test.beforeEach(async ({ page }) => {
    await prepare(page);
    await button(page, 'Create separate copy').click();
    await button(page, 'Use separate profile').click();
    await expect(page.getByText('Local profiles · Separate copy', { exact: true })).toBeVisible();
  });

  test('public and dashboard theme changes persist separately from the original', async ({ page }) => {
    const raw = await original(page);
    const theme = page.locator('html');
    const signal = () => page.evaluate(() => localStorage.getItem('tally.profile.changed'));
    const prior = await signal();
    const first = await theme.getAttribute('data-theme');
    await page.locator('.theme-toggle').click();
    await expect.poll(signal).not.toBe(prior);
    const updated = await signal();
    await page.goto('/#/home');
    await expect(theme).toHaveAttribute('data-theme', first === 'light' ? 'dark' : 'light');
    await page.locator('.theme-toggle').click();
    await expect.poll(signal).not.toBe(updated);
    await page.reload();
    await expect(page.locator('.theme-toggle')).toBeVisible();
    await expect(theme).toHaveAttribute('data-theme', first!);
    expect(await original(page)).toBe(raw);
  });

  test('session edits and deletion persist only in the selected profile', async ({ page }) => {
    const raw = await original(page);
    const dialog = page.getByRole('dialog');
    await button(page, 'Add session').click();
    await dialog.getByLabel('Subject').fill('Geometry');
    await dialog.getByLabel('Minutes studied').fill('30');
    await dialog.getByRole('radio', { name: '3', exact: true }).check({ force: true });
    await button(page, 'Save session').click();
    await expect(dialog).toBeHidden();
    await followTab(page, 'History');
    await page.getByRole('button', { name: /^Edit Geometry/ }).click();
    await dialog.getByLabel('Minutes studied').fill('45');
    await button(page, 'Save changes').click();
    await expect(dialog).toBeHidden();
    await page.reload();
    const row = page.getByRole('listitem').filter({ hasText: 'Geometry' }).last();
    await expect(row).toContainText('45 min');
    await row.getByRole('button', { name: /^More actions/ }).click();
    await button(page, 'Delete session').click();
    await button(page, 'Delete session').click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(page.getByRole('button', { name: /^Edit Maths/ })).toBeVisible();
    await expect(row).toHaveCount(0);
    expect(await original(page)).toBe(raw);
  });

  test('exam changes survive reload and leave original storage intact', async ({ page }) => {
    const raw = await original(page);
    await followTab(page, 'Study tools');
    await button(page, 'Add exam').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Exam name').fill('Geometry exam');
    await dialog.getByLabel('Subject').fill('Maths');
    await dialog.locator('input[type=date]').fill('2027-01-22');
    await button(page, 'Save exam').click();
    await button(page, 'Edit Geometry exam').click();
    await dialog.getByLabel('Exam name').fill('Edited exam');
    await button(page, 'Save changes').click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await button(page, 'Delete Edited exam').click();
    await button(page, 'Delete exam').click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(button(page, 'Add exam')).toBeVisible();
    await expect(button(page, 'Edit Edited exam')).toHaveCount(0);
    expect(await original(page)).toBe(raw);
  });
});
