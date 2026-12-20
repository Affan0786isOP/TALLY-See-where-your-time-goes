import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

function largeBackup(batch: 1 | 2) {
  const sessions = Array.from({ length: 4_400 }, (_, i) => {
    // Four 30-minute sessions per study day, across 1,100 days.
    const createdAt = Date.UTC(2022, 0, 1 + Math.floor(i / 4), 8 + i % 4);
    return {
      id: `0000000${batch}-0000-4000-8000-${String(i).padStart(12, '0')}`,
      studyDate: new Date(createdAt).toISOString().slice(0, 10), createdAt,
      subject: `Fictional course ${batch}`, topic: `Lesson ${i + 1}`, minutes: 30, confidence: 3,
    };
  });
  const backup = {
    format: 'tally-backup', formatVersion: 1, appVersion: '1.4.0', exportedAt: '2026-01-01T00:00:00.000Z',
    data: { schemaVersion: 1, sessions, goalMinutes: 600, exams: [], theme: 'system' },
    focus: { schemaVersion: 1, presets: [], pendingReviews: [], settings: null },
  };
  return { name: `fictional-${batch}.json`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) };
}

async function snapshot(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<string>((resolve, reject) => {
        const request = db.transaction('candidate').objectStore('candidate').get('current');
        request.onsuccess = () => resolve(JSON.stringify(request.result));
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  });
}

async function preview(page: Page, batch: 1 | 2) {
  const restore = page.getByRole('region', { name: 'Restore a Tally backup' });
  await restore.getByLabel('Backup file').setInputFiles(largeBackup(batch));
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(restore.getByRole('heading', { name: 'Restore preview' })).toBeVisible();
  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  return restore.getByRole('button', { name: 'Replace with this backup', exact: true });
}

for (const fault of ['quota on put', 'transaction abort after put success'] as const) {
  test(`DP-11: ${fault} on a second 4,400-session restore preserves the prior Undo after reload`, async ({ page }) => {
    test.setTimeout(90_000);
    const original = JSON.parse((await selectSample(page))!);
    const first = await preview(page, 1);
    await Promise.all([page.waitForEvent('load'), first.click()]);
    const undo = page.getByRole('button', { name: 'Undo last restore', exact: true });
    await expect(undo).toBeVisible();
    const saved = await snapshot(page);
    const state = JSON.parse(saved);
    expect(state.data.sessions).toHaveLength(4_400);
    expect(state.undo.previous.data.sessions).toEqual(original.sessions);
    expect(state.undo.expiresAt).toBeGreaterThan(state.undo.createdAt);

    const second = await preview(page, 2);
    await page.evaluate(boundary => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
        if (this.transaction.db.name !== 'tally.profile.v2' || this.name !== 'candidate' || key !== 'current') {
          return put.call(this, value, key);
        }
        IDBObjectStore.prototype.put = put;
        if (boundary === 'quota on put') {
          document.documentElement.dataset.restoreFault = boundary;
          throw new DOMException('Quota exceeded', 'QuotaExceededError');
        }
        const request = put.call(this, value, key);
        request.addEventListener('success', () => {
          this.transaction.abort();
          document.documentElement.dataset.restoreFault = boundary;
        });
        return request;
      };
    }, fault);
    await second.click();
    await expect(page.getByRole('region', { name: 'Restore a Tally backup' }).getByRole('alert'))
      .toContainText('Restore could not be confirmed');
    await expect(page.locator('html')).toHaveAttribute('data-restore-fault', fault);
    await page.reload();
    await expect(undo).toBeVisible();
    // Compare the complete record, including receipts, Undo ID, previous snapshot and original deadline.
    expect(await snapshot(page)).toBe(saved);

    await undo.click();
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: 'Confirm Undo', exact: true }).click(),
    ]);
    await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
    const reverted = JSON.parse(await snapshot(page));
    expect(reverted.data.sessions).toEqual(original.sessions);
    expect(reverted.undo).toBeUndefined();
  });
}
