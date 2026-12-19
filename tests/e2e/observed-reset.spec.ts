import { openData } from './openData';
import type { Page } from '@playwright/test';
import { expect, observeErrors, SEED, test } from './fixtures';

const PRIMARY = 'tally.data';
const BACKUP = 'tally.recovery';
const RESCUE = '{ "note": "fictional recovery fixture" }';
const CLOCK = new Date('2026-12-19T12:00:00+05:30');
const readRaw = (page: Page, key: string) => page.evaluate((stateKey) => localStorage.getItem(stateKey), key);
const confirm = (page: Page) => page.getByRole('dialog', { name: 'Clear all data?' });

async function openResetFixture(page: Page, problems: string[]) {
  const peer = await page.context().newPage();
  await observeErrors(peer, problems);
  await peer.clock.setFixedTime(CLOCK);
  await peer.addInitScript(({ primary, backup, raw, rescue }) => {
    localStorage.setItem(primary, raw);
    localStorage.setItem(backup, rescue);
  }, { primary: PRIMARY, backup: BACKUP, raw: JSON.stringify(SEED), rescue: RESCUE });
  await peer.goto('/#/dashboard');
  await peer.getByRole('heading', { name: 'Dashboard' }).waitFor();
  await page.clock.setFixedTime(CLOCK);
  await page.addInitScript((primary) => addEventListener('storage', (event) => {
    if (event.isTrusted && event.storageArea === localStorage && event.key === primary) {
      document.documentElement.dataset.resetPrimaryObserved = 'true';
    }
  }), PRIMARY);
  await page.goto('/#/dashboard');
  await openData(page);
  await page.getByRole('main').getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(confirm(page)).toBeVisible();
  return peer;
}

test('a trusted external change prevents confirmed reset even with a stale getter', async ({ page, problems }) => {
  const peer = await openResetFixture(page, problems);
  const prior = await readRaw(page, PRIMARY);
  await page.evaluate(({ key, raw }) => {
    // Only the resetting fixture page sees stale primary bytes. Do not
    // suppress the real browser event or change the second page's getter.
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (asked) {
      return this === localStorage && asked === key ? raw : get.call(this, asked);
    };
  }, { key: PRIMARY, raw: prior });

  await peer.getByRole('button', { name: 'Add session', exact: true }).click();
  const entry = peer.getByRole('dialog', { name: 'Add session' });
  await entry.getByLabel('Subject').fill('Protected Science');
  await entry.getByLabel('Minutes studied').fill('20');
  await entry.getByRole('radio', { name: '3', exact: true }).press('Space');
  await entry.getByRole('button', { name: 'Save session' }).click();
  await expect(entry).toHaveCount(0);
  const latest = await readRaw(peer, PRIMARY);
  expect(latest).toContain('Protected Science');
  await expect(page.locator('html')).toHaveAttribute('data-reset-primary-observed', 'true');
  expect(await readRaw(page, PRIMARY)).toBe(prior);

  const dialog = confirm(page);
  await dialog.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Stored data changed. Reload before clearing data.');
  await dialog.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(dialog).toBeVisible();
  expect(await readRaw(peer, PRIMARY)).toBe(latest);
  expect(await readRaw(peer, BACKUP)).toBe(RESCUE);

  await page.reload();
  await expect(confirm(page)).toHaveCount(0);
  expect(await readRaw(page, PRIMARY)).toBe(latest);
  expect(await readRaw(page, BACKUP)).toBe(RESCUE);
});

test('a confirmed reset with no conflict still clears the isolated primary and recovery bytes', async ({ page, problems }) => {
  const peer = await openResetFixture(page, problems);
  expect(await readRaw(peer, PRIMARY)).toBe(JSON.stringify(SEED));
  expect(await readRaw(peer, BACKUP)).toBe(RESCUE);
  await confirm(page).getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(confirm(page)).toHaveCount(0);
  await expect(page.getByText('All data cleared · Weekly goal back to 10 h')).toBeVisible();
  await expect.poll(() => readRaw(peer, PRIMARY)).toBeNull();
  await expect.poll(() => readRaw(peer, BACKUP)).toBeNull();
});
