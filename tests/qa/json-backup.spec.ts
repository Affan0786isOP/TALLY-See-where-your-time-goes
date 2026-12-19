import { readFileSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { MAX_TALLY_BACKUP_BYTES, preflightBackupEnvelope } from '../../src/domain/backupEnvelope';
import { projectCurrentBackupPrimary } from '../../src/domain/backupPrimary';

const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string };
const fixture = '/tests/qa/json-backup-fixture.html';
const output = 'test-results/json-backup-fixture-dist';
const filename = 'tally-backup-2026-12-19-103045.json';
const expected = {
  format: 'tally-backup', formatVersion: 1, appVersion: version, exportedAt: '2026-12-19T05:00:45.000Z',
  data: {
    schemaVersion: 1,
    sessions: [
      {
        id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-18', createdAt: 42,
        subject: 'Fictional विज्ञान 🧪', topic: 'Imaginary, "quoted" café e\u0301 🐾', minutes: 30, confidence: 4,
      },
      {
        id: '00000000-0000-4000-8000-000000000002', studyDate: '2026-12-18', createdAt: 42,
        subject: 'Fictional विज्ञान 🧪', topic: 'Imaginary, "quoted" café e\u0301 🐾', minutes: 30, confidence: 4,
      },
      {
        id: '00000000-0000-4000-8000-000000000003', studyDate: '2026-12-17', createdAt: 17,
        subject: 'Fictional history', minutes: 25, confidence: 2,
      },
    ],
    goalMinutes: 675,
    exams: [{ id: '00000000-0000-4000-8000-000000000009', name: 'Fictional past اختبار', subject: '', examDate: '2000-02-29' }],
    theme: 'dark',
  },
  focus: { qaFixture: 'known-empty' },
};

const proof = test.extend<{ guard: { seen: string[]; blocked: string[]; errors: string[] } }>({
  guard: [async ({ page, context, baseURL }, use) => {
    const origin = new URL(baseURL!).origin;
    const assets = new Map<string, string>();
    for (const name of await readdir(output + '/assets')) {
      if (name.endsWith('.js')) assets.set('/assets/' + name, 'script');
      if (name.endsWith('.css')) assets.set('/assets/' + name, 'stylesheet');
    }
    const seen: string[] = [];
    const blocked: string[] = [];
    const errors: string[] = [];
    await context.routeWebSocket('**/*', ws => {
      blocked.push('WebSocket');
      return ws.close();
    });
    await context.route('**/*', route => {
      const req = route.request();
      const url = new URL(req.url());
      const document = url.pathname === fixture && req.resourceType() === 'document';
      const applicationAsset = !url.search && assets.get(url.pathname) === req.resourceType();
      if (req.method() !== 'GET' || req.postData() !== null || url.origin !== origin || (!document && !applicationAsset)) {
        blocked.push(`${req.method()} ${req.resourceType()}`);
        return route.abort();
      }
      seen.push(url.pathname);
      return route.continue();
    });
    page.on('pageerror', error => errors.push(error.message));
    await context.addInitScript(() => {
      const metrics = { storage: [] as string[], blobSizes: [] as number[] };
      Object.defineProperty(window, '__jsonBackupQaMetrics', { value: metrics });
      for (const name of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) {
        Object.defineProperty(window, name, {
          configurable: true,
          get() { metrics.storage.push(name); throw new Error('QA forbids storage access'); },
        });
      }
      Object.defineProperty(navigator, 'storage', {
        configurable: true,
        get() { metrics.storage.push('navigator.storage'); throw new Error('QA forbids storage access'); },
      });
      const native = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => {
        metrics.blobSizes.push(blob instanceof Blob ? blob.size : -1);
        return native(blob);
      };
    });
    await use({ seen, blocked, errors });
    expect(blocked, 'outbound HTTP/WS attempts outside exact static fixture requests').toEqual([]);
    expect(errors).toEqual([]);
  }, { auto: true }],
});

const measures = (page: import('@playwright/test').Page) => page.evaluate(() =>
  (window as Window & { __jsonBackupQaMetrics?: { storage: string[]; blobSizes: number[] } }).__jsonBackupQaMetrics ?? null,
);
const ready = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Download', exact: true });

proof('explicit native JSON download is exact UTF-8, reparses as framed current primary, never reads or writes storage', async ({ page, guard }) => {
  await page.goto(fixture);
  await expect(ready(page)).toBeVisible();
  await expect(page.getByText(/Anyone you share this file with can read your subjects and topics/)).toBeVisible();
  await expect(page.getByText(/Your paused timer stays on this device/)).toBeVisible();
  await expect(page.getByRole('status')).toBeEmpty();
  expect(await measures(page)).toEqual({ storage: [], blobSizes: [] });
  expect(guard.seen).toContain(fixture);
  expect(guard.seen.some(path => path.endsWith('.js'))).toBe(true);
  const initialRequests = [...guard.seen];

  // The user-facing click is native; a repeated activation must not duplicate it.
  const starting = page.waitForEvent('download');
  await ready(page).click();
  await ready(page).click();
  const download = await starting;
  expect(await download.failure()).toBeNull();
  expect(download.suggestedFilename()).toBe(filename);
  await expect(page.getByRole('status')).toHaveText('Backup started: ' + filename);
  await expect(page.getByText('No backup started yet.')).toBeVisible(); // not persisted by the witness
  const bytes = await readFile(await download.path());
  expect(bytes).toEqual(Buffer.from(JSON.stringify(expected), 'utf8'));
  expect(await measures(page)).toEqual({ storage: [], blobSizes: [bytes.byteLength] });
  expect(guard.seen).toEqual(initialRequests);

  const frame = preflightBackupEnvelope(bytes);
  expect(frame).toEqual({ kind: 'candidate', envelope: expected });
  if (frame.kind !== 'candidate') throw new Error('Expected framed candidate');
  expect(projectCurrentBackupPrimary(frame.envelope.data)).toEqual({
    kind: 'current-primary-candidate', schemaVersion: 1,
    data: { sessions: expected.data.sessions, goalMinutes: 675, exams: expected.data.exams, theme: 'dark' },
  });
});

proof('cancel and fail-closed inputs never prepare a Blob or transmit data', async ({ page, guard }) => {
  const emitted: string[] = [];
  page.on('download', download => emitted.push(download.suggestedFilename()));
  await page.goto(fixture);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Fixture cancelled')).toBeVisible();
  expect(await measures(page)).toEqual({ storage: [], blobSizes: [] });

  const cases = {
    unsupported: 'unsupported-schema', unversioned: 'unversioned-schema',
    'focus-absent': 'absent', 'focus-unverified': 'unverified', pending: 'pending',
    unconfirmed: 'unconfirmed', 'newer-writer': 'writer', oversized: 'too-large',
  };
  for (const [fixtureCase, reason] of Object.entries(cases)) {
    await page.goto(fixture + '?case=' + fixtureCase);
    const main = page.getByRole('main');
    await expect(main).toHaveAttribute('data-qa-refusal', reason);
    await expect(page.getByText(/Backup contents are unavailable/)).toBeVisible();
    await expect(ready(page)).toHaveCount(0);
    await expect(page.getByRole('status')).toBeEmpty();
    expect(await measures(page)).toEqual({ storage: [], blobSizes: [] });
    if (fixtureCase === 'oversized') {
      expect(Number(await main.getAttribute('data-qa-utf8'))).toBeGreaterThan(MAX_TALLY_BACKUP_BYTES);
      expect(Number(await main.getAttribute('data-qa-units'))).toBeLessThan(MAX_TALLY_BACKUP_BYTES);
    }
  }
  expect(emitted).toEqual([]);
  expect(guard.blocked).toEqual([]);
});
