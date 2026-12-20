import { expect, test, type Page } from '@playwright/test';
import type { ProfileState } from '../../src/storage/profileModel';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first();
const original = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));
const selection = (page: Page) => page.evaluate(() => localStorage.getItem('tally.profile.selected'));
const profiles = (page: Page) => page.getByRole('region', { name: 'Local profiles', exact: true });
const resetMarker = JSON.stringify({ schemaVersion: 1, resetPending: { schemaVersion: 1, minWriter: '1.4' } });

function candidate(page: Page) {
  return page.evaluate(() => new Promise<ProfileState | { pendingCopy: ProfileState }>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
      db.close();
    };
  }));
}

async function interruptCopy(page: Page) {
  await page.goto('/#/dashboard');
  await button(page, 'Load sample data').click();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('30%');
  const raw = await original(page);
  if (!raw) throw new Error('Missing sample data');
  await page.getByText('Local profiles', { exact: true }).click();
  await button(page, 'Review local copy').click();
  await expect(button(page, 'Create separate copy')).toBeVisible();
  await page.evaluate(marker => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      const request = put.call(this, value, key);
      if (this.transaction.db.name === 'tally.profile.v2') {
        IDBObjectStore.prototype.put = put;
        request.addEventListener('success', () => localStorage.setItem('tally.focus', marker), { once: true });
      }
      return request;
    };
  }, resetMarker);
  await button(page, 'Create separate copy').click();
  await expect(profiles(page).locator('[aria-live="polite"]')).toHaveText(/not confirmed|reset/i);
  expect(await page.evaluate(() => localStorage.getItem('tally.focus'))).toBe(resetMarker);
  expect(await original(page)).toBe(raw);
  expect(await selection(page)).toBeNull();
  await expect(button(page, 'Use separate profile')).toHaveCount(0);
  const pending = await candidate(page);
  if (!('pendingCopy' in pending)) throw new Error('Expected an isolated candidate');
  expect(pending.pendingCopy.data.sessions).toEqual(JSON.parse(raw).sessions);
  await page.evaluate(() => localStorage.removeItem('tally.focus'));
  return { raw, pending };
}

async function reviewAfterReload(page: Page) {
  await page.reload();
  await page.getByText('Local profiles', { exact: true }).click();
  await button(page, 'Review local copy').click();
  await expect(button(page, 'Verify unfinished copy')).toBeVisible();
  await expect(button(page, 'Use separate profile')).toHaveCount(0);
  expect(await selection(page)).toBeNull();
  await button(page, 'Verify unfinished copy').click();
}

test('an interrupted copy needs a fresh preview and explicit confirmation before selection', async ({ page }) => {
  const { raw, pending } = await interruptCopy(page);
  await reviewAfterReload(page);
  await page.getByText('Saved sessions (3)', { exact: true }).click();
  for (const topic of ['Algebra', 'Grammar', 'Motion']) await expect(profiles(page)).toContainText(topic);
  await expect(button(page, 'Use separate profile')).toHaveCount(0);
  await button(page, 'Create separate copy').click();
  await expect(button(page, 'Use separate profile')).toBeVisible();
  expect(await selection(page)).toBeNull();
  await button(page, 'Use separate profile').click();
  await expect(page.getByText('Local profiles · Separate copy', { exact: true })).toBeVisible();
  const selected = await candidate(page);
  if ('pendingCopy' in selected) throw new Error('Expected a verified profile');
  expect(await selection(page)).toBe(selected.stamp.profile);
  expect(selected.data).toEqual(pending.pendingCopy.data);
  expect(await original(page)).toBe(raw);
});

test('a quota failure during promotion leaves the copy available for fresh verification', async ({ page }) => {
  await page.goto('/#/dashboard');
  await button(page, 'Load sample data').click();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('30%');
  const raw = await original(page);
  if (!raw) throw new Error('Missing sample data');
  await page.getByText('Local profiles', { exact: true }).click();
  await button(page, 'Review local copy').click();
  await expect(button(page, 'Create separate copy')).toBeVisible();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let writes = 0;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (this.transaction.db.name === 'tally.profile.v2' && ++writes === 2) {
        IDBObjectStore.prototype.put = put;
        throw new DOMException('Profile storage full', 'QuotaExceededError');
      }
      return put.call(this, value, key);
    };
  });
  await button(page, 'Create separate copy').click();
  await expect(profiles(page).locator('[aria-live="polite"]')).toHaveText('Copy not confirmed. Your original profile is still selected. Check both profiles before continuing.');
  await expect(button(page, 'Use separate profile')).toHaveCount(0);
  expect(await selection(page)).toBeNull();
  expect(await original(page)).toBe(raw);
  const pending = await candidate(page);
  if (!('pendingCopy' in pending)) throw new Error('Expected an isolated candidate');
  expect(pending.pendingCopy.data.sessions).toEqual(JSON.parse(raw).sessions);

  await reviewAfterReload(page);
  await expect(page.getByText('Saved sessions (3)', { exact: true })).toBeVisible();
  await button(page, 'Create separate copy').click();
  await expect(button(page, 'Use separate profile')).toBeVisible();
  expect(await candidate(page)).toEqual(pending.pendingCopy);
  expect(await selection(page)).toBeNull();
  expect(await original(page)).toBe(raw);
});

test('direct selection of an unfinished copy cannot open the dashboard', async ({ page }) => {
  const { raw, pending } = await interruptCopy(page);
  await page.evaluate(id => localStorage.setItem('tally.profile.selected', id), pending.pendingCopy.stamp.profile);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Profile unavailable' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your week' })).toHaveCount(0);
  expect(await candidate(page)).toEqual(pending);
  expect(await original(page)).toBe(raw);
});

test('a changed original cannot replace the unfinished copy during verification', async ({ page }) => {
  const { raw, pending } = await interruptCopy(page);
  const changed = JSON.stringify({ ...JSON.parse(raw), goalMinutes: 300 });
  expect(JSON.parse(raw).goalMinutes).not.toBe(300);
  await page.evaluate(value => localStorage.setItem('tally.data', value), changed);
  await reviewAfterReload(page);
  await expect(profiles(page)).toHaveAttribute('aria-busy', 'false');
  await expect(profiles(page).locator('[aria-live="polite"]')).toHaveText(/different|changed|cannot|could not|match/i);
  await expect(button(page, 'Create separate copy')).toHaveCount(0);
  await expect(button(page, 'Use separate profile')).toHaveCount(0);
  expect(await selection(page)).toBeNull();
  expect(await original(page)).toBe(changed);
  expect(await candidate(page)).toEqual(pending);
});
