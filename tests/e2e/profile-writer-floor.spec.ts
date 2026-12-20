import type { Page } from '@playwright/test';
import { expect, observeErrors, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function currentRow(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<string>((resolve, reject) => {
        const read = db.transaction('candidate').objectStore('candidate').get('current');
        read.onsuccess = () => resolve(JSON.stringify(read.result));
        read.onerror = () => reject(read.error);
      });
    } finally { db.close(); }
  });
}

test('DP-18: restore sets the writer floor, rejects a stale reset and clears the floor on Undo', async ({ page, problems }) => {
  const sample = JSON.parse((await selectSample(page))!);
  await page.getByRole('region', { name: 'Manage data' }).getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Back up this device' });
  const downloading = page.waitForEvent('download');
  await summary.getByRole('button', { name: 'Download', exact: true }).click();
  const backup = await downloading;
  expect(await backup.failure()).toBeNull();
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(summary).toBeHidden();

  await button(page, 'Add session').click();
  const editor = page.getByRole('dialog');
  await editor.getByLabel('Subject').fill('Fictional Physics');
  await editor.getByLabel('Minutes studied').fill('20');
  await editor.getByRole('radio', { name: '3', exact: true }).check({ force: true });
  await button(page, 'Save session').click();
  await expect(editor).toBeHidden();
  const before = JSON.parse(await currentRow(page));
  expect(before.data.sessions).toHaveLength(sample.sessions.length + 1);

  const peer = await page.context().newPage();
  await observeErrors(peer, problems);
  // Simulate a tab missing the notification so its reset must face the durable revision check.
  await peer.addInitScript(() => {
    window.addEventListener('storage', event => {
      if (event.key === 'tally.profile.changed') event.stopImmediatePropagation();
    }, true);
  });
  await peer.goto('/#/dashboard');
  await button(peer, 'Clear all data').click();
  const reset = peer.getByRole('dialog');
  await expect(reset).toContainText('selected profile');

  const restore = page.getByRole('region', { name: 'Restore a Tally backup' });
  await restore.getByLabel('Backup file').setInputFiles(await backup.path());
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await Promise.all([
    page.waitForEvent('load'),
    restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click(),
  ]);
  await expect(button(page, 'Undo last restore')).toBeVisible();
  const protectedRow = await currentRow(page);
  const restored = JSON.parse(protectedRow);
  expect(restored.minWriter).toBe('1.4');
  expect(restored.data.sessions).toEqual(sample.sessions);
  expect(restored.undo.previous.data).toEqual(before.data);

  await reset.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(reset.getByRole('alert')).toContainText('reset could not be confirmed');
  expect(await currentRow(peer)).toBe(protectedRow);
  await peer.close();

  await page.reload();
  await expect(button(page, 'Undo last restore')).toBeVisible();
  expect(await currentRow(page)).toBe(protectedRow);
  await button(page, 'Undo last restore').click();
  await Promise.all([page.waitForEvent('load'), button(page, 'Confirm Undo').click()]);
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  const reverted = JSON.parse(await currentRow(page));
  expect(reverted.data).toEqual(before.data);
  expect(reverted).not.toHaveProperty('undo');
  expect(reverted).not.toHaveProperty('minWriter');
});
