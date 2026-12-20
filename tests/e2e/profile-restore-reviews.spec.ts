import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

type SelectedProfile = {
  data: { sessions: { id: string; subject: string; minutes: number }[] };
  focus: { pending: { review: { runId: string } }[] };
  credits?: { runId: string; sessionIds: string[] }[];
  undo?: unknown;
};

function selectedProfile(page: Page) {
  return page.evaluate(() => new Promise<SelectedProfile>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onerror = () => reject(read.error);
      read.onsuccess = () => resolve(read.result);
      db.close();
    };
  }));
}

test('Undo restores a saved Focus session exactly once after importing its older pending review', async ({ page }, testInfo) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const subject = 'Fictional optics';
  const start = Date.parse('2026-12-19T12:00:00+05:30');
  await page.clock.setFixedTime(new Date(start));
  const original = await selectSample(page);
  const sessions = (await selectedProfile(page)).data.sessions;
  await followTab(page, 'Focus');
  await page.getByLabel('Duration (minutes)').fill('1');
  await button('Start').click();
  await expect(button('Pause')).toBeVisible();
  await page.clock.setFixedTime(new Date(start + 75_000));
  await page.reload();
  await expect(button('Review')).toBeVisible();

  // Back up before preparing History entries so Undo must match the run ID alone.
  await followTab(page, 'Dashboard');
  await page.getByRole('region', { name: 'Manage data' }).getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Back up this device' });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    summary.getByRole('button', { name: 'Download', exact: true }).click(),
  ]);
  const path = testInfo.outputPath('pending-review.json');
  await download.saveAs(path);
  const backup = JSON.parse(await readFile(path, 'utf8'));
  expect(backup.data.sessions).toEqual(sessions);
  expect(backup.focus.pendingReviews).toHaveLength(1);
  const [pending] = backup.focus.pendingReviews;
  expect(pending.batch).toBeUndefined();
  const runId = pending.review.runId;
  await expect(summary).toContainText('Last backup started on this device');
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();

  await followTab(page, 'Focus');
  await button('Review').click();
  await page.getByLabel('Subject', { exact: true }).fill(subject);
  await page.getByRole('radio', { name: '4', exact: true }).check();
  await button('Review changes').click();
  await button('Save to History').click();
  await expect(page.getByText('Saved to History.').first()).toBeVisible();
  const saved = await selectedProfile(page);
  const added = saved.data.sessions.filter(row => row.subject === subject);
  expect(added).toHaveLength(1);
  expect(added[0]!.minutes).toBe(1);
  expect(saved.data.sessions.filter(row => row.subject !== subject)).toEqual(sessions);
  expect(saved.credits).toEqual([{ runId, sessionIds: [added[0]!.id] }]);
  expect(saved.focus.pending).toEqual([]);

  await followTab(page, 'Dashboard');
  const restore = page.getByRole('region', { name: 'Restore a Tally backup' });
  await restore.getByLabel('Backup file').setInputFiles(path);
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await Promise.all([page.waitForEvent('load'), button('Replace with this backup').click()]);
  await expect(button('Undo last restore')).toBeVisible();
  const restored = await selectedProfile(page);
  expect(restored.data.sessions).toEqual(sessions);
  expect(restored.credits ?? []).toEqual([]);
  expect(restored.focus.pending).toEqual([pending]);

  await button('Undo last restore').click();
  await Promise.all([page.waitForEvent('load'), button('Confirm Undo').click()]);
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await followTab(page, 'History');
  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: subject })).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Review Focus/ })).toHaveCount(0);
  const reverted = await selectedProfile(page);
  expect(reverted.data.sessions).toEqual(saved.data.sessions);
  expect(reverted.credits).toEqual(saved.credits);
  expect(reverted.focus.pending).toEqual([]);
  expect(reverted.undo).toBeUndefined();
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
