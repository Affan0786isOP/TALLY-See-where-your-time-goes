import { expect, test, type Page } from '@playwright/test';
import type { ProfileState } from '../../src/storage/profileModel';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

function readProfile(page: Page) {
  return page.evaluate(() => new Promise<ProfileState>((resolve, reject) => {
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

test('discarding a previous review preserves the running timer and History after reload', async ({ page }) => {
  await page.clock.install();
  const original = await selectSample(page);
  const before = await readProfile(page);
  await followTab(page, 'Focus');
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  const first = (await readProfile(page)).focus.run;
  if (!first) throw new Error('Expected the first countdown to be running');
  await page.clock.fastForward(26 * 60_000);
  await expect(page).toHaveTitle(/^Focus complete/);

  await button(page, 'New timer').click();
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  const { run, pending } = (await readProfile(page)).focus;
  if (!run) throw new Error('Expected a second countdown to be running');
  expect(run.id).not.toBe(first.id);
  expect(pending.map(item => item.review.runId)).toEqual([first.id]);
  await button(page, 'Pending reviews (1)').click();
  await button(page, 'Discard review').click();
  await button(page, 'Confirm discard review').click();
  await expect(button(page, 'Pending reviews (1)')).toHaveCount(0);
  await expect.poll(async () => (await readProfile(page)).focus.pending).toEqual([]);

  await page.reload();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(button(page, 'Pending reviews (1)')).toHaveCount(0);
  const after = await readProfile(page);
  expect(after.focus.run?.id).toBe(run.id);
  expect(after.focus.pending).toEqual([]);
  expect(after.data.sessions).toEqual(before.data.sessions);
  await followTab(page, 'History');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
