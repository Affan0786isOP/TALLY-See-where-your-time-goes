import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

function readProfile(page: Page) {
  return page.evaluate(() => new Promise<unknown>((resolve, reject) => {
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

test('DP-24 duplicate IDs and daily overflow identify rows without exposing session details or writing records', async ({ page }) => {
  const raw = await selectSample(page);
  const data = page.getByRole('region', { name: 'Manage data' });
  await data.getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Back up this device' });
  const downloading = page.waitForEvent('download');
  await summary.getByRole('button', { name: 'Download', exact: true }).click();
  const download = await downloading;
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  await expect(summary).toContainText('Last backup started on this device');
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(summary).toBeHidden();
  const before = await readProfile(page);

  const [first, second, third] = backup.data.sessions;
  backup.data.sessions = [
    { ...first, minutes: 1440 },
    { ...second, id: first.id, subject: 'Fictional private seminar' },
    { ...third, studyDate: first.studyDate, minutes: 1, topic: 'Fictional private topic' },
  ];
  const restore = page.getByRole('region', { name: 'Restore a Tally backup' });
  await restore.getByLabel('Backup file').setInputFiles({
    name: 'invalid-sessions.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(restore.getByRole('alert')).toHaveText(
    '2 session problems. Session 2 has a duplicate ID. Session 3 takes the daily total above 1,440 minutes. Nothing was changed. Choose another file.',
  );
  await expect(page.locator('body')).not.toContainText('Fictional private');
  await expect(restore).not.toContainText(first.id);
  await expect(restore.getByRole('button', { name: 'Restore', exact: true })).toBeHidden();
  await expect(restore.getByRole('heading', { name: 'Restore preview' })).toHaveCount(0);
  expect(await readProfile(page)).toEqual(before);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(raw);
});
