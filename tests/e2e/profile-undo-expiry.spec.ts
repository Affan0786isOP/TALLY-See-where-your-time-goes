import { readFile, writeFile } from 'node:fs/promises';
import type { Locator, Page, TestInfo } from '@playwright/test';
import { expect, test } from './fixtures';
import { selectSample, waitForProfileDashboard } from './profileCrashFixture';

const RESTORED_AT = new Date('2026-12-16T12:00:00+05:30');
const EXPIRES_AT = new Date(RESTORED_AT.getTime() + 7 * 24 * 60 * 60 * 1000);

const button = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true });
const dataPanel = (page: Page) => page.getByRole('region', { name: 'Manage data' });
const undoHeading = (page: Page) => dataPanel(page).getByRole('heading', { name: 'Undo last restore' });
const legacyData = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));

type Candidate = { data: { sessions: unknown[] }; undo?: { expiresAt: number } };

async function readCandidate(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<Candidate>((resolve, reject) => {
        const read = db.transaction('candidate').objectStore('candidate').get('current');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
    } finally { db.close(); }
  });
}

async function addManualSession(page: Page, subject: string, minutes: string) {
  await button(page, 'Add session').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Subject').fill(subject);
  await dialog.getByLabel('Minutes studied').fill(minutes);
  await dialog.getByRole('radio', { name: '3', exact: true }).check({ force: true });
  await button(page, 'Save session').click();
  await expect(dialog).toBeHidden();
}

// Backs up the sample, adds a manual session, restores the backup and reloads,
// leaving a fresh seven-day Undo copy created at RESTORED_AT.
async function restoreWithUndo(page: Page, testInfo: TestInfo) {
  await page.clock.setFixedTime(RESTORED_AT);
  const raw = await selectSample(page, true);
  const restored = JSON.parse(raw!).sessions;
  const backupPath = testInfo.outputPath('sample-backup.json');

  await dataPanel(page).getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Back up this device' });
  const downloading = page.waitForEvent('download');
  await summary.getByRole('button', { name: 'Download', exact: true }).click();
  const download = await downloading;
  expect(await download.failure()).toBeNull();
  await writeFile(backupPath, await readFile(await download.path(), 'utf8'), 'utf8');
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();

  await addManualSession(page, 'Fictional Manual Biology', '30');
  const restore = page.getByRole('region', { name: 'Restore a Tally backup' });
  await restore.getByLabel('Backup file').setInputFiles(backupPath);
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await Promise.all([
    page.waitForEvent('load'),
    restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click(),
  ]);
  // Wait for the asynchronously imported database before testing another reload.
  await expect(undoHeading(page)).toBeVisible();
  await waitForProfileDashboard(page);
  await page.reload();
  await expect(undoHeading(page)).toBeVisible();
  await waitForProfileDashboard(page);
  const saved = await readCandidate(page);
  expect(saved.undo?.expiresAt).toBe(EXPIRES_AT.getTime());
  expect(saved.data.sessions).toEqual(restored);
  return { raw, restored };
}

async function bootAt(page: Page, time: Date, hash: string) {
  await waitForProfileDashboard(page);
  // A new document models boot expiry without letting the old Dashboard expire Undo.
  await page.goto('about:blank');
  await page.clock.setFixedTime(time);
  await page.goto('/' + hash);
}

test('expired Undo is discarded on boot straight to History, keeping restored data', async ({ page }, testInfo) => {
  const { raw, restored } = await restoreWithUndo(page, testInfo);

  await bootAt(page, EXPIRES_AT, '#/history');

  await expect.poll(async () => (await readCandidate(page)).undo).toBeUndefined();
  expect((await readCandidate(page)).data.sessions).toEqual(restored);
  expect(await legacyData(page)).toBe(raw);
  await expect(page.getByText('Fictional Manual Biology')).toBeHidden();
});

test('expired Undo is discarded on Dashboard and cannot overwrite restored data', async ({ page }, testInfo) => {
  const { raw, restored } = await restoreWithUndo(page, testInfo);

  await bootAt(page, EXPIRES_AT, '#/dashboard');

  const panel = dataPanel(page);
  await expect(panel).toContainText('The undo deadline has passed.');
  await expect(panel).toContainText('The undo copy was discarded. This restore is now permanent.');
  await expect(button(panel, 'Undo last restore')).toHaveCount(0);
  await expect.poll(async () => (await readCandidate(page)).undo).toBeUndefined();
  expect((await readCandidate(page)).data.sessions).toEqual(restored);
  expect(await legacyData(page)).toBe(raw);
});

test('clock passing the deadline with Dashboard open withdraws Undo instead of overwriting', async ({ page }, testInfo) => {
  const { raw, restored } = await restoreWithUndo(page, testInfo);

  await page.clock.setFixedTime(EXPIRES_AT);

  await expect(dataPanel(page)).toContainText('The undo deadline has passed.');
  await expect(page.getByRole('button', { name: 'Confirm Undo', exact: true })).toHaveCount(0);
  await expect(dataPanel(page)).toContainText('The undo copy was discarded. This restore is now permanent.');
  await expect.poll(async () => (await readCandidate(page)).undo).toBeUndefined();
  await waitForProfileDashboard(page);
  await page.reload();
  await waitForProfileDashboard(page);
  expect((await readCandidate(page)).data.sessions).toEqual(restored);
  expect(await legacyData(page)).toBe(raw);
});

test('the next edit invalidates Undo before the seven days end', async ({ page }, testInfo) => {
  const { restored } = await restoreWithUndo(page, testInfo);

  await addManualSession(page, 'Fictional Edit Chemistry', '20');

  await expect(undoHeading(page)).toBeHidden();
  const afterEdit = await readCandidate(page);
  expect(afterEdit.undo).toBeUndefined();
  expect(afterEdit.data.sessions).toHaveLength(restored.length + 1);

  await waitForProfileDashboard(page);
  await page.reload();
  await waitForProfileDashboard(page);
  await expect(dataPanel(page)).toBeVisible();
  await expect(undoHeading(page)).toBeHidden();
  expect((await readCandidate(page)).data.sessions).toHaveLength(restored.length + 1);
});

test('failed expiry cleanup under quota keeps the data, retains the slot and offers no Undo', async ({ page }, testInfo) => {
  const { raw, restored } = await restoreWithUndo(page, testInfo);
  // Init scripts survive the reload below, so the boot-time cleanup write hits the quota.
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (this.transaction.db.name === 'tally.profile.v2') throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return put.call(this, value, key);
    };
  });

  await bootAt(page, EXPIRES_AT, '#/dashboard');

  const panel = dataPanel(page);
  await expect(panel.getByRole('alert')).toContainText('Tally could not confirm the undo copy was discarded.');
  await expect(button(panel, 'Undo last restore')).toHaveCount(0);
  const kept = await readCandidate(page);
  expect(kept.undo?.expiresAt).toBe(EXPIRES_AT.getTime());
  expect(kept.data.sessions).toEqual(restored);
  expect(await legacyData(page)).toBe(raw);
});
