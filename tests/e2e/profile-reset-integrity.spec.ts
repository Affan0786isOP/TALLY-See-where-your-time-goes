import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

function snapshot(page: Page) {
  return page.evaluate(() => new Promise<{ row: string; original: string | null }>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onerror = () => reject(read.error);
      read.onsuccess = () => resolve({
        row: JSON.stringify(read.result), original: localStorage.getItem('tally.data'),
      });
      db.close();
    };
  }));
}

async function setLayout(page: Page, layout: 'Compact' | 'Standard') {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: 'Preferences' }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) await panel.locator('summary').click();
  await panel.getByRole('radio', { name: layout, exact: true }).check();
  await panel.getByRole('button', { name: 'Save preferences' }).click();
  await expect(panel.getByText('Preferences saved.', { exact: true })).toBeVisible();
  await followTab(page, 'Dashboard');
}

async function restoreWorkspace(page: Page, path: string) {
  await setLayout(page, 'Compact');
  await page.getByRole('region', { name: 'Manage data' }).getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Back up this device' });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    summary.getByRole('button', { name: 'Download', exact: true }).click(),
  ]);
  await download.saveAs(path);
  await expect(summary).toContainText('Last backup started on this device');
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();

  await setLayout(page, 'Standard');
  const restore = page.getByRole('region', { name: 'Restore a Tally backup' });
  await restore.getByLabel('Backup file').setInputFiles(path);
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await Promise.all([
    page.waitForEvent('load'),
    restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click(),
  ]);
}

test('aborted reset preserves the restored profile and retry clears sessions, workspace, activity and Undo together', async ({ page }, testInfo) => {
  test.slow();
  const original = await selectSample(page);
  await restoreWorkspace(page, testInfo.outputPath('compact.json'));
  const undo = page.getByRole('button', { name: 'Undo last restore', exact: true });
  await expect(undo).toBeVisible();
  const before = await snapshot(page);
  expect(before.original).toBe(original);
  const restored = JSON.parse(before.row);
  expect(restored.data.sessions).toHaveLength(3);
  expect(restored.workspace.preferences.layout).toBe('compact');
  expect(restored.activity.started).toBe(true);
  expect(restored.undo.previous.workspace.preferences.layout).toBe('standard');
  expect(restored.minWriter).toBe('1.4');

  const clear = page.getByRole('button', { name: 'Clear all data', exact: true });
  const dialog = page.getByRole('dialog');
  const confirm = dialog.getByRole('button', { name: 'Clear all data', exact: true });
  await clear.click();
  await expect(dialog).toContainText('3 sessions');
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      const request = put.call(this, value, key);
      if (this.transaction.db.name === 'tally.profile.v2' && this.name === 'candidate' && key === 'current') {
        IDBObjectStore.prototype.put = put;
        request.addEventListener('success', () => {
          this.transaction.abort();
          document.documentElement.dataset.resetAborted = 'true';
        });
      }
      return request;
    };
  });
  await confirm.click();
  await expect(page.locator('html')).toHaveAttribute('data-reset-aborted', 'true');
  await expect(dialog.getByRole('alert')).toContainText('reset could not be confirmed');
  expect(await snapshot(page)).toEqual(before);
  await page.reload();
  await expect(undo).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'compact');
  expect(await snapshot(page)).toEqual(before);

  await clear.click();
  await confirm.click();
  await expect(dialog).toBeHidden();
  const after = await snapshot(page);
  expect(after.original).toBe(original);
  const stamp = { profile: restored.stamp.profile, epoch: restored.stamp.epoch + 1, revision: 0 };
  // Exact row equality excludes any retained Undo snapshot, writer floor or workspace metadata.
  expect(JSON.parse(after.row)).toEqual({
    version: 2, stamp,
    data: { schemaVersion: 1, sessions: [], exams: [], goalMinutes: 600, theme: 'system' },
    focus: { run: null, pending: [] },
    receipts: [{ token: expect.any(String), effect: 'reset', before: restored.stamp, after: stamp }],
  });
  await page.reload();
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await expect(undo).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'standard');
  expect(await snapshot(page)).toEqual(after);
});
