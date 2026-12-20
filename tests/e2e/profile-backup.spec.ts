import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const dataPanel = (page: Page) => page.getByRole('region', { name: 'Manage data' });
const summaryRegion = (page: Page) => page.getByRole('region', { name: 'Back up this device' });
const legacyData = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));

for (const timerState of ['running', 'paused'] as const) {
  test(`selected profile Back up downloads valid JSON with sample records and excludes ${timerState} timer subject`, async ({ page }) => {
    const raw = await selectSample(page);
    const expectedSessions = JSON.parse(raw!).sessions;
    const timerSubject = `Fictional ${timerState} timer subject`;

    await followTab(page, 'Focus');
    await button(page, 'Add a subject (optional)').click();
    await page.getByRole('combobox', { name: 'Subject (optional)' }).fill(timerSubject);
    await button(page, 'Apply').click();
    await button(page, 'Start').click();
    await expect(button(page, 'Pause')).toBeVisible();
    if (timerState === 'paused') {
      await button(page, 'Pause').click();
      await expect(button(page, 'Resume')).toBeVisible();
    }

    await followTab(page, 'Dashboard');
    await dataPanel(page).getByRole('button', { name: 'Back up', exact: true }).click();

    const summary = summaryRegion(page);
    await expect(summary).toBeVisible();
    await expect(summary).toContainText(`Your ${timerState} timer stays on this device.`);
    await expect(summary).toContainText('Running or paused timers, temporary or unsynced work, recovery copies, and Undo history are not included.');

    const networkWrites: string[] = [];
    const origin = new URL(page.url()).origin;
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (!['GET', 'HEAD'].includes(request.method()) || (['http:', 'https:'].includes(url.protocol) && url.origin !== origin)) {
        networkWrites.push(`${request.method()} ${url.origin}`);
      }
    });

    const downloading = page.waitForEvent('download');
    await summary.getByRole('button', { name: 'Download', exact: true }).click();
    const download = await downloading;

    expect(download.suggestedFilename()).toMatch(/^tally-backup-\d{4}-\d{2}-\d{2}-\d{6}\.json$/);
    expect(await download.failure()).toBeNull();

    const text = await readFile(await download.path(), 'utf8');
    expect(text).not.toContain(timerSubject);

    const parsed = JSON.parse(text);
    expect(parsed.format).toBe('tally-backup');
    expect(parsed.formatVersion).toBe(1);
    expect(parsed.appVersion).toMatch(/^\d+\.\d+\.\d+(?:[-+][a-z0-9.+-]+)?$/i);
    expect(typeof parsed.exportedAt).toBe('string');
    expect(parsed.data.schemaVersion).toBe(1);
    expect(parsed.data.sessions).toEqual(expectedSessions);
    expect(parsed.focus).toEqual({ schemaVersion: 1, settings: null, presets: [], pendingReviews: [] });

    await expect(summary.getByRole('status')).toContainText(/Backup started: tally-backup-/);
    expect(networkWrites).toEqual([]);
    expect(await legacyData(page)).toBe(raw);
  });
}

test('second tab mutation between BackupSummary and Download blocks file with role alert', async ({ page, context }) => {
  const raw = await selectSample(page);

  await dataPanel(page).getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = summaryRegion(page);
  await expect(summary).toBeVisible();

  const peer = await context.newPage();
  await peer.goto('/#/dashboard');
  await expect(peer.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();

  await button(peer, 'Add session').click();
  const dialog = peer.getByRole('dialog');
  await dialog.getByLabel('Subject').fill('Fictional Peer Biology');
  await dialog.getByLabel('Minutes studied').fill('30');
  await dialog.getByRole('radio', { name: '3', exact: true }).check({ force: true });
  await button(peer, 'Save session').click();
  await expect(dialog).toBeHidden();

  let downloaded = false;
  page.on('download', () => { downloaded = true; });
  await summary.getByRole('button', { name: 'Download', exact: true }).click();

  await expect(summary.getByRole('alert')).toBeVisible();
  expect(downloaded).toBe(false);
  expect(await legacyData(page)).toBe(raw);
  expect(await legacyData(peer)).toBe(raw);
});

test('a refused persistent storage request leaves backup usable and starts are recorded locally', async ({ page }) => {
  let requests = 0;
  await page.exposeFunction('recordPersistRequest', () => { requests++; });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', { configurable: true, value: {
      async persist() {
        await (window as unknown as { recordPersistRequest(): Promise<void> }).recordPersistRequest();
        return false;
      },
    } });
  });
  await selectSample(page);
  for (const prior of [false, true]) {
    await button(page, 'Back up').click();
    const summary = summaryRegion(page);
    if (prior) await expect(summary).toContainText('Last backup started on this device');
    const started = page.waitForEvent('download');
    await button(page, 'Download').click();
    const file = await started;
    const body = JSON.parse(await readFile(await file.path(), 'utf8'));
    expect(Object.keys(body).sort()).toEqual(['appVersion', 'data', 'exportedAt', 'focus', 'format', 'formatVersion']);
    expect(body.focus).not.toHaveProperty('activity');
    await expect(summary).toContainText('Last backup started on this device');
    await expect(summary.getByRole('status')).toContainText('Backup started');
    await expect.poll(() => requests).toBe(1);
    await page.reload();
  }
  expect(requests).toBe(1);
});

test('DP-36 a failed backup receipt cannot trigger repeat storage requests', async ({ page }) => {
  let requests = 0;
  await page.exposeFunction('countPersist', () => { requests++; });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', { configurable: true, value: {
      async persist() {
        await (window as unknown as { countPersist(): Promise<void> }).countPersist();
        return false;
      },
    } });
  });
  const raw = await selectSample(page);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (this.transaction.db.name === 'tally.profile.v2') throw new DOMException('Full', 'QuotaExceededError');
      return put.call(this, value, key);
    };
  });
  for (const failure of [true, false, false]) {
    await button(page, 'Back up').click();
    const started = page.waitForEvent('download');
    await button(page, 'Download').click();
    expect(JSON.parse(await readFile(await (await started).path(), 'utf8')).data.sessions).toHaveLength(3);
    if (failure) {
      await expect(page.getByText(/The date could not be verified/)).toBeVisible();
      expect(requests).toBe(0);
    } else {
      await expect(summaryRegion(page)).toContainText('Last backup started on this device');
      await expect.poll(() => requests).toBe(1);
    }
    expect(await legacyData(page)).toBe(raw);
    await page.reload();
  }
  expect(requests).toBe(1);
});
