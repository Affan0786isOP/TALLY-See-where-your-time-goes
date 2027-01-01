import { readFile, writeFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample, waitForProfileDashboard } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const dataPanel = (page: Page) => page.getByRole('region', { name: 'Manage data' });
const summaryRegion = (page: Page) => page.getByRole('region', { name: 'Back up this device' });
const restoreRegion = (page: Page) => page.getByRole('region', { name: 'Restore a Tally backup' });
const legacyData = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));

async function readCandidateSessions(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const state = await new Promise<{ data: { sessions: unknown[] } }>((resolve, reject) => {
        const read = db.transaction('candidate').objectStore('candidate').get('current');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
      return state.data.sessions;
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

  await expect(summary).toContainText('Last backup started on this device');
  await writeFile(targetPath, await readFile(await download.path(), 'utf8'), 'utf8');
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(summary).toBeHidden();
}

test('selected profile roundtrip backs up sample, restores over manual session, and supports Undo last restore', async ({ page }, testInfo) => {
  const raw = await selectSample(page, true);
  const expectedSessions = JSON.parse(raw!).sessions;
  const backupPath = testInfo.outputPath('sample-backup.json');
  const manualSubject = 'Fictional Manual Biology';

  await downloadBackupTo(page, backupPath);

  await addManualSession(page, manualSubject, '30');
  const withManual = await readCandidateSessions(page);
  expect(withManual).toHaveLength(expectedSessions.length + 1);

  const restore = restoreRegion(page);
  await restore.getByLabel('Backup file').setInputFiles(backupPath);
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
  expect(await readCandidateSessions(page)).toEqual(expectedSessions);
  expect(await legacyData(page)).toBe(raw);

  await followTab(page, 'History');
  await expect(page.getByText(manualSubject)).toBeHidden();
  await followTab(page, 'Dashboard');

  await dataPanel(page).getByRole('button', { name: 'Undo last restore', exact: true }).click();
  const confirmUndo = page.getByRole('button', { name: 'Confirm Undo', exact: true });
  await expect(confirmUndo).toBeVisible();
  await Promise.all([page.waitForEvent('load'), confirmUndo.click()]);
  await expect(confirmUndo).toBeHidden();

  await waitForProfileDashboard(page);
  await page.reload();
  await waitForProfileDashboard(page);
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  expect(await readCandidateSessions(page)).toEqual(withManual);
  expect(await legacyData(page)).toBe(raw);

  await followTab(page, 'History');
  await expect(page.locator('.history-subject').filter({ hasText: manualSubject })).toHaveCount(1);
  await expect(page.locator('.history-subject').filter({ hasText: manualSubject })).toBeVisible();
});

test('corrupted backup file is rejected without changing profile or original data', async ({ page }, testInfo) => {
  const raw = await selectSample(page, true);
  const expectedSessions = JSON.parse(raw!).sessions;
  const corruptedPath = testInfo.outputPath('corrupted-backup.json');
  await writeFile(corruptedPath, '{not valid json', 'utf8');

  const restore = restoreRegion(page);
  await restore.getByLabel('Backup file').setInputFiles(corruptedPath);

  await expect(restore.getByRole('alert')).toContainText(
    'This file is not a complete, valid Tally backup. Nothing was changed. Choose another file.',
  );
  await expect(restore.getByRole('button', { name: 'Restore', exact: true })).toBeHidden();
  expect(await readCandidateSessions(page)).toEqual(expectedSessions);
  expect(await legacyData(page)).toBe(raw);
});

test('second tab mutation between Restore preview and confirmation blocks restore with role alert', async ({ page, context }, testInfo) => {
  const raw = await selectSample(page, true);
  const backupPath = testInfo.outputPath('sample-backup.json');
  const peerSubject = 'Fictional Peer Physics';

  await downloadBackupTo(page, backupPath);

  const restore = restoreRegion(page);
  await restore.getByLabel('Backup file').setInputFiles(backupPath);
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(restore.getByRole('heading', { name: 'Restore preview' })).toBeVisible();

  const peer = await context.newPage();
  await peer.goto('/#/dashboard');
  await expect(peer.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await addManualSession(peer, peerSubject, '45');
  const peerSessions = await readCandidateSessions(peer);

  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click();

  await expect(restore.getByRole('alert')).toContainText(
    'Restore could not be confirmed. Reload and check your records before trying again.',
  );
  expect(await readCandidateSessions(page)).toEqual(peerSessions);
  expect(await legacyData(page)).toBe(raw);
  expect(await legacyData(peer)).toBe(raw);
});
