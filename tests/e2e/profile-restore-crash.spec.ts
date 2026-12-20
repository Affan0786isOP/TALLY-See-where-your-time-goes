import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Locator, type Page, chromium, expect, test as base } from '@playwright/test';
import { getChromiumLaunchOptions } from '../../playwright.config';
import { observeErrors } from './fixtures';
import { selectSample } from './profileCrashFixture';

type Boundary = 'before commit' | 'before readback';
type CandidateState = { stamp: unknown; data: { sessions: unknown[] }; undo?: unknown };

// Same disposable-profile launcher as restart.spec.ts: every call closes
// Chromium completely, then relaunches it on the same temporary directory.
const test = base.extend<{ openProfile: () => Promise<Page> }>({
  openProfile: async ({ baseURL }, use, info) => {
    info.slow();
    const profile = await mkdtemp(join(tmpdir(), 'tally-restore-crash-'));
    const problems: string[] = [];
    const { viewport, isMobile, hasTouch, timezoneId } = info.project.use;
    let context: BrowserContext | undefined;
    try {
      await use(async () => {
        await context?.close();
        context = await chromium.launchPersistentContext(profile, {
          ...getChromiumLaunchOptions(), baseURL, viewport, isMobile, hasTouch, timezoneId,
        });
        const page = context.pages()[0] ?? await context.newPage();
        await observeErrors(page, problems);
        await page.clock.setFixedTime(new Date('2026-12-16T09:00:00+05:30'));
        await page.goto('/#/dashboard');
        return page;
      });
      expect(problems).toEqual([]);
    } finally {
      try {
        await context?.close();
      } finally {
        await rm(profile, { recursive: true, force: true, maxRetries: 3 });
      }
    }
  },
});

const button = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true });
const dataPanel = (page: Page) => page.getByRole('region', { name: 'Manage data' });
const restoreRegion = (page: Page) => page.getByRole('region', { name: 'Restore a Tally backup' });
const undoButton = (page: Page) => dataPanel(page).getByRole('button', { name: 'Undo last restore', exact: true });
const legacyData = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));
const ready = (page: Page) => expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();

function readCandidate(page: Page): Promise<CandidateState> {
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

async function downloadBackupTo(page: Page, targetPath: string) {
  await dataPanel(page).getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Back up this device' });
  const downloading = page.waitForEvent('download');
  await summary.getByRole('button', { name: 'Download', exact: true }).click();
  const download = await downloading;
  expect(await download.failure()).toBeNull();
  await expect(summary).toContainText('Last backup started on this device');
  await writeFile(targetPath, await readFile(await download.path(), 'utf8'), 'utf8');
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(summary).toBeHidden();
}

// Preview and arm the confirmation; the caller clicks the final button.
async function previewRestore(page: Page, backupPath: string) {
  const restore = restoreRegion(page);
  await restore.getByLabel('Backup file').setInputFiles(backupPath);
  await button(restore, 'Restore').click();
  await expect(restore.getByRole('heading', { name: 'Restore preview' })).toBeVisible();
  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  return button(restore, 'Replace with this backup');
}

async function armUndo(page: Page) {
  await undoButton(page).click();
  return button(page, 'Confirm Undo');
}

// Hold the next profile write at the boundary, then kill the whole browser.
async function crashDuring(page: Page, boundary: Boundary, act: () => Promise<unknown>) {
  const client = await page.context().newCDPSession(page);
  await page.evaluate(boundary => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      const request = put.call(this, value, key);
      if (this.transaction.db.name !== 'tally.profile.v2') return request;
      if (boundary === 'before commit') {
        request.addEventListener('success', () => {
          const keepAlive = () => { this.count().onsuccess = keepAlive; };
          keepAlive();
          console.info('restore barrier');
        });
      } else {
        this.transaction.addEventListener('complete', () => console.info('restore barrier'));
        // The app must not observe completion (or reload) before the crash.
        this.transaction.oncomplete = null;
      }
      return request;
    };
  }, boundary);
  const reached = page.waitForEvent('console', event => event.text() === 'restore barrier');
  await act();
  await reached;
  const closed = page.context().waitForEvent('close');
  void client.send('Browser.crash').catch(() => {});
  await closed;
}

async function setup(openProfile: () => Promise<Page>, backupPath: string) {
  const first = await openProfile();
  const raw = await selectSample(first);
  const sample = JSON.parse(raw!).sessions as unknown[];
  await downloadBackupTo(first, backupPath);
  await addManualSession(first, 'Fictional Manual Biology', '30');
  const withManual = (await readCandidate(first)).data.sessions;
  expect(withManual).toHaveLength(sample.length + 1);
  return { raw, sample, withManual };
}

for (const boundary of ['before commit', 'before readback'] as const) {
  test(`full Chromium crash during restore ${boundary}`, async ({ openProfile }, testInfo) => {
    const backupPath = testInfo.outputPath('fictional-backup.json');
    const { raw, sample, withManual } = await setup(openProfile, backupPath);
    // A clean restart first isolates the restore from any pending selection.
    const page = await openProfile();
    await ready(page);
    const before = await readCandidate(page);
    expect(before.undo).toBeUndefined();
    const confirm = await previewRestore(page, backupPath);
    await crashDuring(page, boundary, () => confirm.click());

    const recovered = await openProfile();
    await ready(recovered);
    expect(await legacyData(recovered)).toBe(raw);
    const state = await readCandidate(recovered);
    if (boundary === 'before commit') {
      // Nothing of the restore is visible: the row is exactly the old one.
      expect(state).toEqual(before);
      await expect(undoButton(recovered)).toHaveCount(0);
      return;
    }
    expect(state.data.sessions).toEqual(sample);
    expect(state.stamp).not.toEqual(before.stamp);
    expect(state.undo).toBeTruthy();
    await expect(undoButton(recovered)).toBeVisible();

    // The retained Undo copy must still put back every pre-restore record.
    await Promise.all([recovered.waitForEvent('load'), (await armUndo(recovered)).click()]);
    await ready(recovered);
    expect((await readCandidate(recovered)).data.sessions).toEqual(withManual);
    expect(await legacyData(recovered)).toBe(raw);
  });

  test(`full Chromium crash during Undo ${boundary}`, async ({ openProfile }, testInfo) => {
    const backupPath = testInfo.outputPath('fictional-backup.json');
    const first = await openProfile();
    const { raw, sample, withManual } = await setup(async () => first, backupPath);
    await Promise.all([first.waitForEvent('load'), (await previewRestore(first, backupPath)).click()]);
    await ready(first);

    const page = await openProfile();
    await ready(page);
    const restored = await readCandidate(page);
    expect(restored.data.sessions).toEqual(sample);
    expect(restored.undo).toBeTruthy();
    const confirm = await armUndo(page);
    await crashDuring(page, boundary, () => confirm.click());

    const recovered = await openProfile();
    await ready(recovered);
    expect(await legacyData(recovered)).toBe(raw);
    const state = await readCandidate(recovered);
    if (boundary === 'before commit') {
      // Undo never happened, so its copy is retained untouched and still works.
      expect(state).toEqual(restored);
      await expect(undoButton(recovered)).toBeVisible();
      await Promise.all([recovered.waitForEvent('load'), (await armUndo(recovered)).click()]);
      await ready(recovered);
      expect((await readCandidate(recovered)).data.sessions).toEqual(withManual);
      return;
    }
    expect(state.data.sessions).toEqual(withManual);
    expect(state.stamp).not.toEqual(restored.stamp);
    // A committed Undo consumes its copy: no stale second Undo remains.
    expect(state.undo).toBeUndefined();
    await expect(undoButton(recovered)).toHaveCount(0);
  });
}
