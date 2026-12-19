import { expect, test } from '@playwright/test';
import { MAX_TALLY_BACKUP_BYTES } from '../../src/domain/backupEnvelope';

const fixture = '/tests/qa/restore-file-review-fixture.html';
const input = 'Backup file';
const restore = 'Restore preview';
const valid = {
  format: 'tally-backup', formatVersion: 1, appVersion: '1.2.1', exportedAt: '2026-12-19T05:00:45.000Z',
  data: {
    schemaVersion: 1, goalMinutes: 450, theme: 'dark',
    sessions: [
      { id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-17', createdAt: 42,
        subject: 'Fictional विज्ञान', topic: 'Fictional draft 🧪', minutes: 30, confidence: 4 },
      { id: '00000000-0000-4000-8000-000000000002', studyDate: '2026-12-18', createdAt: 43,
        subject: 'Fictional Sciences', minutes: 60, confidence: 3 },
    ],
    exams: [],
  },
  focus: { schemaVersion: 1, settings: null, presets: [], pendingReviews: [] },
};
const file = (value: unknown) => ({
  name: 'fictional-tally.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)),
});
const metrics = (page: import('@playwright/test').Page) => page.evaluate(() =>
  (window as Window & { __restoreFileQa?: { attempted: string[]; fileReads: number } }).__restoreFileQa,
);

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    const telemetry = { attempted: [] as string[], fileReads: 0 };
    Object.defineProperty(window, '__restoreFileQa', { value: telemetry });
    for (const key of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) {
      Object.defineProperty(window, key, { configurable: true, get() {
        telemetry.attempted.push(key);
        throw Error('Restore file review must not access storage');
      } });
    }
    const read = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = function (this: Blob) {
      telemetry.fileReads += 1;
      return read.call(this);
    };
  });
});

test('local file preview shows full before/after, and peer change invalidates until explicit re-preview', async ({ page, context }) => {
  await page.goto(fixture);
  const choose = page.getByLabel(input, { exact: true });
  await choose.setInputFiles(file(valid));
  const card = page.getByRole('region', { name: restore });
  await expect(card.getByText('File: fictional-tally.json', { exact: true })).toBeVisible();
  const sessions = card.getByRole('row', { name: /Saved sessions/ });
  await expect(sessions.getByRole('cell')).toHaveText(['1', '2']);
  await expect(card.getByRole('row', { name: 'Weekly goal 10 h 7 h 30 min' })).toBeVisible();
  await expect(card.getByRole('row', { name: 'Theme Light Dark' })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Replace with this backup' })).toBeDisabled();

  const peer = await context.newPage();
  await peer.goto(fixture);
  await peer.getByRole('button', { name: 'Advance fictional peer' }).click();
  await expect(card.getByRole('alert')).toContainText('Your data changed');
  await expect(card.getByRole('table')).toHaveCount(0);
  await expect(card.getByRole('button', { name: 'Replace with this backup' })).toHaveCount(0);
  await card.getByRole('button', { name: 'Preview again' }).click();
  await expect(card.getByRole('row', { name: /Saved sessions/ }).getByRole('cell')).toHaveText(['2', '2']);
  await expect(card.getByRole('button', { name: 'Replace with this backup' })).toBeDisabled();
  await card.getByRole('button', { name: 'Cancel' }).press('Escape');
  await expect(card).toHaveCount(0);
  await expect(choose).toBeFocused();
  expect(await metrics(page)).toEqual({ attempted: [], fileReads: 2 });
});

test('invalid, unknown Focus, newer and oversized files never show a partial preview', async ({ page }) => {
  await page.goto(fixture);
  const choose = page.getByLabel(input, { exact: true });
  const card = page.getByRole('region', { name: restore });
  const cases = [
    { choice: { name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{') }, message: /could not be read as JSON/ },
    { choice: file({ ...valid, data: { ...valid.data, sessions: [valid.data.sessions[0], valid.data.sessions[0]] } }), message: /Saved records.*did not pass validation/ },
    { choice: file({ ...valid, focus: { qaFixture: 'known-empty' } }), message: /cannot verify the Focus data/ },
    { choice: file({ ...valid, formatVersion: 2 }), message: /made by a newer Tally/ },
    { choice: { name: 'large.json', mimeType: 'application/json', buffer: Buffer.alloc(MAX_TALLY_BACKUP_BYTES + 1, 32) }, message: /larger than 5 MB/ },
  ];
  for (const { choice, message } of cases) {
    await choose.setInputFiles(choice);
    await expect(card.getByRole('alert')).toContainText(message);
    await expect(card.getByRole('table')).toHaveCount(0);
    await expect(card.getByRole('button', { name: 'Replace with this backup' })).toHaveCount(0);
  }
  // Oversized is rejected using File.size before byte materialization.
  expect(await metrics(page)).toEqual({ attempted: [], fileReads: 4 });
});

test('does not guess device counts and never offers replacement for a running destination timer', async ({ page }) => {
  await page.goto(fixture + '?state=unavailable');
  await page.getByLabel(input).setInputFiles(file(valid));
  let card = page.getByRole('region', { name: restore });
  await expect(card.getByRole('alert')).toContainText('Your saved data could not be verified');
  await expect(card.getByRole('table')).toHaveCount(0);

  await page.goto(fixture + '?state=timer');
  await page.getByLabel(input).setInputFiles(file(valid));
  card = page.getByRole('region', { name: restore });
  await expect(card.getByRole('alert')).toContainText('A timer is running on this device');
  await expect(card.getByRole('button', { name: 'Replace with this backup' })).toBeDisabled();
  expect(await metrics(page)).toEqual({ attempted: [], fileReads: 1 });
});
