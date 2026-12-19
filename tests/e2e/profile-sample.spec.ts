import { expect, test, type Page } from '@playwright/test';
import { followTab } from './fixtures';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first();
const original = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));
const selection = (page: Page) => page.evaluate(() => localStorage.getItem('tally.profile.selected'));

async function prepareSelectedProfile(page: Page) {
  await page.goto('/#/dashboard');
  await button(page, 'Load sample data').click();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('30%');
  const raw = await original(page);
  expect(raw).toBeTruthy();
  await page.getByText('Local profiles', { exact: true }).click();
  await button(page, 'Review local copy').click();
  await expect(button(page, 'Create separate copy')).toBeVisible();
  await button(page, 'Create separate copy').click();
  await button(page, 'Use separate profile').click();
  await expect(page.getByText('Local profiles · Separate copy', { exact: true })).toBeVisible();
  expect(await selection(page)).toBeTruthy();
  return raw;
}

async function resetSelectedProfile(page: Page) {
  await button(page, 'Clear all data').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('3 sessions');
  await dialog.getByRole('button', { name: 'Clear all data' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('10 hours short');
}

test('selected profile loads exact sample records once after reset and survives reload', async ({ page }) => {
  const raw = await prepareSelectedProfile(page);
  await resetSelectedProfile(page);

  await button(page, 'Load sample data').click();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('30%');
  await expect(button(page, 'Load sample data')).toBeDisabled();

  await followTab(page, 'History');
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(3);
  await expect(page.getByRole('listitem').filter({ hasText: 'Maths' })).toContainText('Algebra');
  await expect(page.getByRole('listitem').filter({ hasText: 'English' })).toContainText('Grammar');
  await expect(page.getByRole('listitem').filter({ hasText: 'Science' })).toContainText('Motion');

  await page.reload();
  await expect(rows).toHaveCount(3);
  await expect(page.getByRole('listitem').filter({ hasText: 'Maths' })).toContainText('60 min');
  await expect(page.getByRole('listitem').filter({ hasText: 'English' })).toContainText('60 min');
  await expect(page.getByRole('listitem').filter({ hasText: 'Science' })).toContainText('60 min');

  await followTab(page, 'Dashboard');
  await expect(page.getByText('Local profiles · Separate copy', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('30%');
  await expect(button(page, 'Load sample data')).toBeDisabled();
  expect(await selection(page)).toBeTruthy();
  expect(await original(page)).toBe(raw);
});

test('stale tab cannot load sample data after a peer tab adds a manual session', async ({ page, context }) => {
  const raw = await prepareSelectedProfile(page);
  await resetSelectedProfile(page);

  const peer = await context.newPage();
  // The writer succeeds but cannot send its best-effort invalidation.
  await peer.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'tally.profile.changed') throw new DOMException('Full', 'QuotaExceededError');
      set.call(this, key, value);
    };
  });
  await peer.goto('/#/dashboard');
  await expect(peer.getByText('Local profiles · Separate copy', { exact: true })).toBeVisible();

  await button(peer, 'Add session').click();
  const dialog = peer.getByRole('dialog');
  await dialog.getByLabel('Subject').fill('Fictional Geography');
  await dialog.getByLabel('Minutes studied').fill('45');
  await dialog.getByRole('radio', { name: '3', exact: true }).check({ force: true });
  await button(peer, 'Save session').click();
  await expect(dialog).toBeHidden();

  await expect(button(page, 'Load sample data')).toBeEnabled();
  await button(page, 'Load sample data').click();
  await expect(page.getByRole('alert').filter({ hasText: 'The sample' })).toContainText('The sample could not be verified. Reload and check History before trying again.');

  await peer.reload();
  await followTab(peer, 'History');
  await expect(peer.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await expect(peer.getByRole('listitem').filter({ hasText: 'Fictional Geography' })).toContainText('45 min');
  await expect(peer.getByRole('listitem').filter({ hasText: 'Maths' })).toHaveCount(0);
  await expect(peer.getByRole('listitem').filter({ hasText: 'English' })).toHaveCount(0);
  await expect(peer.getByRole('listitem').filter({ hasText: 'Science' })).toHaveCount(0);

  expect(await original(peer)).toBe(raw);
  expect(await original(page)).toBe(raw);
});
