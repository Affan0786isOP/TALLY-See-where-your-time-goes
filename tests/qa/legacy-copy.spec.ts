import { expect, test, type Page } from '@playwright/test';
import type { prepareLegacyCopy } from '../../src/storage/legacyCopy';
import type { createProfileDatabase } from '../../src/storage/profileDatabase';

declare global {
  interface Window {
    preparedCopy: ReturnType<typeof prepareLegacyCopy>;
    copyTarget: ReturnType<typeof createProfileDatabase>;
  }
}

const legacy = JSON.stringify({
  schemaVersion: 1, goalMinutes: 450, theme: 'dark', exams: [], timer: null,
  sessions: [{ id: 'e145ee37-881d-4263-93f9-2af31ce54c87', subject: 'Maths', studyDate: '2026-12-19',
    minutes: 30, confidence: 4, createdAt: 1 }],
});

async function open(page: Page) {
  await page.goto('/tests/qa/study-authority-fixture.html');
  await page.evaluate(async paths => {
    const { prepareLegacyCopy } = await import(paths.copy);
    const { createProfileDatabase } = await import(paths.destination);
    window.preparedCopy = prepareLegacyCopy(indexedDB, localStorage, () => crypto.randomUUID());
    window.copyTarget = createProfileDatabase(indexedDB);
  }, { copy: '/src/storage/legacyCopy.ts', destination: '/src/storage/profileDatabase.ts' });
}

test.beforeEach(async ({ page }) => {
  await open(page);
  await page.evaluate(raw => localStorage.setItem('tally.data', raw), legacy);
});

const preview = (page: Page) => page.evaluate(() => window.preparedCopy.preview());
const confirm = (page: Page, id: string) => page.evaluate(token => window.preparedCopy.confirm(token, 'COPY'), id);
const read = (page: Page) => page.evaluate(() => window.copyTarget.read());

test('explicit consent copies only the sealed projection and preserves the original through reload', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const result = await window.preparedCopy.preview();
    if (result.status === 'preview') result.snapshot.sessions[0]!.minutes = 999;
    return result;
  });
  if (result.status !== 'preview') throw new Error(result.reason);
  expect(await read(page)).toEqual({ status: 'uninitialized' });
  expect(await confirm(page, result.id)).toEqual({ status: 'copied', destinationProfile: result.id });
  await open(page);
  expect(await read(page)).toMatchObject({ status: 'committed', value: {
    stamp: { profile: result.id, epoch: 0, revision: 0 }, focus: { run: null, pending: [] },
    data: { sessions: [{ subject: 'Maths', minutes: 30 }], theme: 'dark', goalMinutes: 450 },
  } });
  expect(await preview(page)).toEqual({ status: 'refused', reason: 'destination-not-empty' });
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(legacy);
});

test('a peer edit or a new recovery copy blocks adoption without initializing a target', async ({ page, context }) => {
  const peer = await context.newPage();
  await open(peer);
  const intent = await preview(page);
  if (intent.status !== 'preview') throw new Error(intent.reason);
  await peer.evaluate(() => localStorage.setItem('tally.data', localStorage.getItem('tally.data') + ' '));
  expect(await confirm(page, intent.id)).toEqual({ status: 'refused', reason: 'source-changed' });
  await peer.evaluate(() => localStorage.setItem('tally.recovery', 'keep'));
  expect(await preview(page)).toEqual({ status: 'refused', reason: 'source-unsupported' });
  expect(await read(page)).toEqual({ status: 'uninitialized' });
});

test('previously absent Focus storage must be checked again at confirmation', async ({ page }) => {
  const intent = await preview(page);
  if (intent.status !== 'preview') throw new Error(intent.reason);
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('tally.focus', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('focus').put('unknown', 'current');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { request.result.close(); resolve(); };
  }));
  expect(await confirm(page, intent.id)).toEqual({ status: 'refused', reason: 'legacy-focus-unverified' });
  expect(await read(page)).toEqual({ status: 'uninitialized' });
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(legacy);
});
