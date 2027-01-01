import { readFile, writeFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample, waitForProfileDashboard } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const dataPanel = (page: Page) => page.getByRole('region', { name: 'Manage data' });
const summaryRegion = (page: Page) => page.getByRole('region', { name: 'Back up this device' });
const restoreRegion = (page: Page) => page.getByRole('region', { name: 'Restore a Tally backup' });
const legacyData = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));

type CandidateState = {
  data: { sessions: unknown[] };
  focus: { run: unknown };
  undo?: unknown;
};

async function readCandidateState(page: Page): Promise<CandidateState> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<CandidateState>((resolve, reject) => {
        const read = db.transaction('candidate').objectStore('candidate').get('current');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
    } finally {
      db.close();
    }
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

async function downloadBackupTo(page: Page, targetPath: string) {
  await dataPanel(page).getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = summaryRegion(page);
  await expect(summary).toBeVisible();

  const downloading = page.waitForEvent('download');
  await summary.getByRole('button', { name: 'Download', exact: true }).click();
  const download = await downloading;
  expect(await download.failure()).toBeNull();

  await writeFile(targetPath, await readFile(await download.path(), 'utf8'), 'utf8');
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(summary).toBeHidden();
}

async function abortProfilePutWithQuota(page: Page) {
  await page.evaluate(() => {
    const originalPut = IDBObjectStore.prototype.put;
    (window as unknown as { __restoreProfilePut?: () => void }).__restoreProfilePut = () => {
      IDBObjectStore.prototype.put = originalPut;
    };
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (this.transaction.db.name === 'tally.profile.v2') {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }
      return originalPut.call(this, value, key);
    };
  });
}

test('synchronous quota failure in put on second restore attempt preserves previous Undo and all data across reload', async ({ page }, testInfo) => {
  const raw = await selectSample(page, true);
  const expectedSessions = JSON.parse(raw!).sessions;
  const firstBackupPath = testInfo.outputPath('fictional-backup-1.json');
  const secondBackupPath = testInfo.outputPath('fictional-backup-2.json');
  const manualSubject = 'Fictional Manual Chemistry';

  await downloadBackupTo(page, firstBackupPath);
  await addManualSession(page, manualSubject, '30');
  await downloadBackupTo(page, secondBackupPath);

  const restore = restoreRegion(page);
  await restore.getByLabel('Backup file').setInputFiles(firstBackupPath);
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(restore.getByRole('heading', { name: 'Restore preview' })).toBeVisible();

  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await Promise.all([
    page.waitForEvent('load'),
    restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click(),
  ]);

  await waitForProfileDashboard(page);
  await page.reload();
  await waitForProfileDashboard(page);
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await expect(dataPanel(page).getByRole('button', { name: 'Undo last restore', exact: true })).toBeVisible();

  const stateAfterFirstRestore = await readCandidateState(page);
  expect(stateAfterFirstRestore.data.sessions).toEqual(expectedSessions);
  expect(stateAfterFirstRestore.undo).toBeTruthy();

  await restore.getByLabel('Backup file').setInputFiles(secondBackupPath);
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(restore.getByRole('heading', { name: 'Restore preview' })).toBeVisible();

  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await abortProfilePutWithQuota(page);
  await restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click();

  await expect(restore.getByRole('alert')).toContainText(
    'Restore could not be confirmed. Reload and check your records before trying again.',
  );
  expect(await readCandidateState(page)).toEqual(stateAfterFirstRestore);
  expect(await legacyData(page)).toBe(raw);

  await waitForProfileDashboard(page);
  await page.reload();
  await waitForProfileDashboard(page);
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await expect(dataPanel(page).getByRole('button', { name: 'Undo last restore', exact: true })).toBeVisible();
  expect(await readCandidateState(page)).toEqual(stateAfterFirstRestore);
  expect(await legacyData(page)).toBe(raw);
});

test('running Focus timer blocks restore preview without changing profile or legacy data', async ({ page }, testInfo) => {
  const raw = await selectSample(page, true);
  const backupPath = testInfo.outputPath('fictional-timer-backup.json');

  await downloadBackupTo(page, backupPath);

  await followTab(page, 'Focus');
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeVisible();
  const stateBeforeAttempt = await readCandidateState(page);
  expect(stateBeforeAttempt.focus.run).toBeTruthy();

  await followTab(page, 'Dashboard');
  const restore = restoreRegion(page);
  await restore.getByLabel('Backup file').setInputFiles(backupPath);
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();

  await expect(restore.getByRole('alert')).toContainText(
    'A Focus timer is running or paused on this device. Finish it, then preview this backup again.',
  );
  await expect(restore.getByRole('heading', { name: 'Restore preview' })).toHaveCount(0);
  expect(await readCandidateState(page)).toEqual(stateBeforeAttempt);
  expect(await legacyData(page)).toBe(raw);

  await waitForProfileDashboard(page);
  await page.reload();
  await waitForProfileDashboard(page);
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  expect(await readCandidateState(page)).toEqual(stateBeforeAttempt);
  expect(await legacyData(page)).toBe(raw);

  await followTab(page, 'Focus');
  await expect(button(page, 'Pause')).toBeVisible();
});
