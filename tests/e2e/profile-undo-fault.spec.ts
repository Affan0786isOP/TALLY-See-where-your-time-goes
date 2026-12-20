import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

async function snapshot(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const row = await new Promise<string>((resolve, reject) => {
        const read = db.transaction('candidate').objectStore('candidate').get('current');
        read.onsuccess = () => resolve(JSON.stringify(read.result));
        read.onerror = () => reject(read.error);
      });
      return { row, legacy: localStorage.getItem('tally.data') };
    } finally { db.close(); }
  });
}

async function restoreBackup(page: Page) {
  const session = {
    id: '00000001-0000-4000-8000-000000000001', studyDate: '2025-01-01', createdAt: Date.UTC(2025, 0, 1, 8),
    subject: 'Fictional course', topic: 'Lesson 1', minutes: 30, confidence: 3,
  };
  const backup = {
    format: 'tally-backup', formatVersion: 1, appVersion: '1.4.0', exportedAt: '2026-01-01T00:00:00.000Z',
    data: { schemaVersion: 1, sessions: [session], goalMinutes: 600, exams: [], theme: 'system' },
    focus: { schemaVersion: 1, presets: [], pendingReviews: [], settings: null },
  };
  const restore = page.getByRole('region', { name: 'Restore a Tally backup' });
  await restore.getByLabel('Backup file').setInputFiles({
    name: 'fictional.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  });
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await Promise.all([
    page.waitForEvent('load'),
    restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click(),
  ]);
  return session;
}

for (const fault of ['quota on put', 'transaction abort after put success'] as const) {
  test(`Undo with ${fault} preserves the selected profile and can be retried after reload`, async ({ page }) => {
    const raw = await selectSample(page);
    const original = JSON.parse((await snapshot(page)).row);
    const session = await restoreBackup(page);
    const undo = page.getByRole('button', { name: 'Undo last restore', exact: true });
    const confirm = page.getByRole('button', { name: 'Confirm Undo', exact: true });
    await expect(undo).toBeVisible();
    const saved = await snapshot(page);
    expect(saved.legacy).toBe(raw);
    const restored = JSON.parse(saved.row);
    expect(restored.data.sessions).toEqual([session]);
    expect(restored.undo.previous.data).toEqual(original.data);

    await undo.click();
    await page.evaluate(boundary => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
        if (this.transaction.db.name !== 'tally.profile.v2' || this.name !== 'candidate' || key !== 'current') {
          return put.call(this, value, key);
        }
        IDBObjectStore.prototype.put = put;
        if (boundary === 'quota on put') {
          document.documentElement.dataset.undoFault = boundary;
          throw new DOMException('Quota exceeded', 'QuotaExceededError');
        }
        const request = put.call(this, value, key);
        request.addEventListener('success', () => {
          this.transaction.abort();
          document.documentElement.dataset.undoFault = boundary;
        });
        return request;
      };
    }, fault);
    await confirm.click();
    await expect(page.locator('html')).toHaveAttribute('data-undo-fault', fault);
    await expect(page.getByRole('region', { name: 'Undo last restore' }).getByRole('alert'))
      .toContainText('Undo could not be confirmed');
    expect(await snapshot(page)).toEqual(saved);

    await page.reload();
    await expect(undo).toBeVisible();
    expect(await snapshot(page)).toEqual(saved);
    await undo.click();
    await Promise.all([page.waitForEvent('load'), confirm.click()]);
    await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
    const retry = await snapshot(page);
    expect(retry.legacy).toBe(raw);
    const reverted = JSON.parse(retry.row);
    expect(reverted.data).toEqual(original.data);
    expect(reverted.focus).toEqual(original.focus);
    expect(reverted.undo).toBeUndefined();
  });
}
