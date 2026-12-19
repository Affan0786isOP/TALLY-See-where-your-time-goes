import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first();
const original = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));
const selection = (page: Page) => page.evaluate(() => localStorage.getItem('tally.profile.selected'));
const databaseNames = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map(db => db.name));

async function prepareOriginal(page: Page) {
  await page.goto('/#/dashboard');
  await button(page, 'Load sample data').click();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('30%');
  const raw = await original(page);
  expect(raw).toBeTruthy();
  return raw!;
}

async function expectRecoveryScreen(page: Page) {
  await expect(page.getByRole('heading', { name: 'Profile unavailable' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('TALLY could not verify the selected profile. No records were changed.');
  await expect(button(page, 'Try again')).toBeVisible();
  await expect(button(page, 'Open original profile')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your week' })).toHaveCount(0);
}

async function returnToOriginal(page: Page, raw: string) {
  await button(page, 'Open original profile').click();
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('30%');
  expect(await selection(page)).toBeNull();
  expect(await original(page)).toBe(raw);
}

test('missing profile database blocks fallback, creates no database on read, and allows explicit return to original', async ({ page }) => {
  const raw = await prepareOriginal(page);
  expect(await databaseNames(page)).not.toContain('tally.profile.v2');

  await page.evaluate(() => localStorage.setItem('tally.profile.selected', 'fictional-missing-profile'));
  await page.reload();

  await expectRecoveryScreen(page);
  expect(await selection(page)).toBe('fictional-missing-profile');
  expect(await original(page)).toBe(raw);
  expect(await databaseNames(page)).not.toContain('tally.profile.v2');

  await button(page, 'Try again').click();
  await expectRecoveryScreen(page);
  expect(await selection(page)).toBe('fictional-missing-profile');
  expect(await original(page)).toBe(raw);
  expect(await databaseNames(page)).not.toContain('tally.profile.v2');

  await returnToOriginal(page, raw);
  expect(await databaseNames(page)).not.toContain('tally.profile.v2');
});

test('malformed profile pointer blocks fallback, preserves original data, and allows explicit return to original', async ({ page }) => {
  const raw = await prepareOriginal(page);

  for (const malformedPointer of ['', '   ', '{"malformed":true}']) {
    await page.evaluate(value => localStorage.setItem('tally.profile.selected', value), malformedPointer);
    await page.reload();

    await expectRecoveryScreen(page);
    expect(await selection(page)).toBe(malformedPointer);
    expect(await original(page)).toBe(raw);
    expect(await databaseNames(page)).not.toContain('tally.profile.v2');

    await returnToOriginal(page, raw);
  }
});

for (const identified of [true, false]) {
  test(`corrupt profile blocks fallback and preserves records with ${identified ? 'known' : 'missing'} identity`, async ({ page }) => {
    const raw = await prepareOriginal(page);
    const stamp = { profile: 'fictional-corrupt-profile', epoch: 0, revision: 1 };
    const damaged = { ...(identified ? { version: 2, stamp, receipts: [{ after: stamp }] } : {}),
      corrupt: 'fictional-broken-payload' };
    await page.evaluate(async damaged => {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('tally.profile.v2', 1);
        request.onupgradeneeded = () => {
          request.result.createObjectStore('candidate');
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('candidate', 'readwrite');
          // Recreate the shared reference even when the transport cloned by value.
          if (damaged.stamp && damaged.receipts) damaged.receipts[0]!.after = damaged.stamp;
          tx.objectStore('candidate').put(damaged, 'current');
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
      });
      localStorage.setItem('tally.profile.selected', 'fictional-corrupt-profile');
    }, damaged);

    await page.reload();

    await expectRecoveryScreen(page);
    expect(await selection(page)).toBe('fictional-corrupt-profile');
    expect(await original(page)).toBe(raw);
    expect(await databaseNames(page)).toContain('tally.profile.v2');

    await button(page, 'Check for rescue copy').click();
    if (identified) {
      await expect(page.getByText(/private text that may include timer details/)).toBeVisible();
      const download = page.waitForEvent('download');
      await button(page, 'Download rescue text').click();
      const file = await download;
      expect(file.suggestedFilename()).toBe('tally-profile-rescue.txt');
      expect(await readFile(await file.path(), 'utf8')).toBe(JSON.stringify(damaged));
    } else {
      await expect(page.getByRole('status')).toContainText('No rescue copy found');
      await expect(button(page, 'Download rescue text')).toHaveCount(0);
    }
    const storedAfterRead = await page.evaluate(async () => {
      return await new Promise<unknown>((resolve, reject) => {
        const request = indexedDB.open('tally.profile.v2', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('candidate', 'readonly');
          const read = tx.objectStore('candidate').get('current');
          read.onsuccess = () => {
            db.close();
            resolve(read.result);
          };
          read.onerror = () => {
            db.close();
            reject(read.error);
          };
        };
      });
    });
    expect(storedAfterRead).toEqual(damaged);

    await returnToOriginal(page, raw);
  });
}
