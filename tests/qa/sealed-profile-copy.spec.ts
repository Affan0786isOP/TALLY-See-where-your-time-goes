import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';

declare global {
  interface Window {
    qaSealedWriteTransactions: number;
  }
}

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const BASE = '/tests/qa/sealed-profile-copy-fixture.html';
const profile = {
  sessions: [{
    id: '58bdaee7-3f72-4b47-8a77-e611f726f0d1', createdAt: 1, studyDate: '2026-12-16',
    subject: 'Fictional maths', topic: 'Synthetic notes', minutes: 24, confidence: 3,
  }],
  goalMinutes: 60,
  theme: 'dark',
};
let server: ViteDevServer;
let cache: string;
let origin: string;

test.beforeAll(async () => {
  cache = await mkdtemp(join(tmpdir(), 'tally-sealed-copy-vite-'));
  server = await createServer({
    root: ROOT, cacheDir: cache,
    server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false, watch: null },
    clearScreen: false,
  });
  await server.listen();
  const address = server.httpServer?.address() as AddressInfo | null;
  if (!address?.port) throw new Error('No loopback port for this fixture.');
  origin = `http://127.0.0.1:${address.port}`;
});

test.afterAll(async () => {
  await server?.close();
  if (cache) await rm(cache, { recursive: true, force: true });
});

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    // No real data is opened. Fail if the fixture even tries the real key names.
    window.qaSealedLegacyCalls = [];
    const verify = (key: string) => {
      if (key !== 'tally.data' && key !== 'tally.recovery') return;
      window.qaSealedLegacyCalls.push(key);
      throw new Error('A sealed fixture must not access legacy key names.');
    };
    const read = Storage.prototype.getItem;
    const write = Storage.prototype.setItem;
    const remove = Storage.prototype.removeItem;
    Storage.prototype.getItem = function (key) { verify(key); return read.call(this, key); };
    Storage.prototype.setItem = function (key, value) { verify(key); return write.call(this, key, value); };
    Storage.prototype.removeItem = function (key) { verify(key); return remove.call(this, key); };
  });
});

function open(page: Page, query = '') {
  return page.goto(origin + BASE + query);
}

const status = (page: Page) => page.getByRole('status');
const inspect = (page: Page) => page.evaluate(() => window.qaInspectSealedCopy());
const end = (page: Page) => page.evaluate(() => ({
  completed: window.qaSealedTargetCompleted,
  abortedRequest: window.qaSealedAbortedRequest,
  legacyCalls: window.qaSealedLegacyCalls,
}));

async function preview(page: Page) {
  await page.getByRole('button', { name: 'Preview snapshot' }).click();
  await expect(page.getByRole('heading', { name: 'Snapshot preview' })).toBeVisible();
  await expect(status(page)).toHaveText('Preview only. No copy has been made.');
  await expect(page.getByText('Fictional maths · 60 minute weekly goal · dark theme')).toBeVisible();
}

async function confirm(page: Page, word = 'COPY') {
  await page.getByLabel('Type COPY to confirm').fill(word);
  await page.getByRole('button', { name: 'Confirm copy' }).click();
}

test('only correct explicit confirmation copies exact allowed fields; a fresh observer and replay verify it', async ({ page, context }) => {
  await open(page, '?seed');
  const peer = await context.newPage();
  await open(peer);
  const initial = await inspect(page);
  expect(initial.target).toMatchObject({ kind: 'verified-empty', revision: 0 });

  await preview(page);
  expect(await inspect(page)).toEqual(initial);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(status(page)).toHaveText('Copy cancelled.');
  expect(await inspect(page)).toEqual(initial);

  await preview(page);
  await confirm(page, 'copy');
  await expect(status(page)).toHaveText('Type COPY exactly. Nothing was copied.');
  expect(await inspect(page)).toEqual(initial);
  expect(await end(page)).toEqual({ completed: 0, abortedRequest: 0, legacyCalls: [] });

  await preview(peer);
  await confirm(page);
  await expect(status(page)).toHaveText('Copy confirmed in the fictional destination.');
  expect(await end(page)).toEqual({ completed: 1, abortedRequest: 0, legacyCalls: [] });
  const observer = await context.newPage();
  await open(observer);
  const saved = await inspect(observer);
  expect(saved.source).toEqual(initial.source);
  expect(saved.target).toEqual({
    version: 1, kind: 'copied', profileId: 'fixture-target', generation: 'fixture-target-gen', revision: 1,
    source: { id: 'fixture-snapshot', generation: 'fixture-source-gen', revision: 1 },
    profile,
  });

  // This second confirmation was previewed while the target was empty. It
  // cannot replay into the now populated destination, even with valid wording.
  await confirm(peer);
  await expect(status(peer)).toHaveText('The destination is no longer verified empty. Nothing was copied.');
  expect(await inspect(peer)).toEqual(saved);
  expect(await end(peer)).toEqual({ completed: 0, abortedRequest: 0, legacyCalls: [] });
  expect((await end(observer)).legacyCalls).toEqual([]);
});

for (const event of ['source-bytes', 'source-revision'] as const) {
  test(`after preview, ${event} drift refuses without touching either observed record`, async ({ page, context }) => {
    await open(page, '?seed');
    await preview(page);
    const actor = await context.newPage();
    await open(actor, '?qa-controls');
    await actor.evaluate(event => window.qaChangeSealedCopy(event), event);
    const changed = await inspect(actor);
    expect(changed.target).toMatchObject({ kind: 'verified-empty', revision: 0 });
    await confirm(page);
    await expect(status(page)).toHaveText('The staged snapshot changed. Nothing was copied.');
    expect(await inspect(page)).toEqual(changed);
    expect(await end(page)).toEqual({ completed: 0, abortedRequest: 0, legacyCalls: [] });
  });
}

test('an unknown destination replaces the previewed empty marker and refuses without authorizing a reset', async ({ page, context }) => {
  await open(page, '?seed');
  await preview(page);
  const actor = await context.newPage();
  await open(actor, '?qa-controls');
  await actor.evaluate(() => window.qaChangeSealedCopy('target-unknown'));
  const changed = await inspect(actor);
  expect(changed.target).toEqual({ unexpected: true });
  await confirm(page);
  await expect(status(page)).toHaveText('The destination is no longer verified empty. Nothing was copied.');
  expect(await inspect(page)).toEqual(changed);
  expect(await end(page)).toEqual({ completed: 0, abortedRequest: 0, legacyCalls: [] });
});

test('a confirmed abort leaves no copy; explicit preview and retry succeeds exactly once', async ({ page, context }) => {
  await open(page, '?seed&fault=abort');
  const initial = await inspect(page);
  await preview(page);
  await confirm(page);
  await expect(status(page)).toHaveText('The copy could not be confirmed.');
  expect(await end(page)).toEqual({ completed: 0, abortedRequest: 1, legacyCalls: [] });

  const observer = await context.newPage();
  await observer.addInitScript(() => {
    // Count write-capable transactions in the disposable fixture, not reads.
    window.qaSealedWriteTransactions = 0;
    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...params) {
      if (this.name === 'qa:sealed-profile-copy' && params[1] === 'readwrite') window.qaSealedWriteTransactions++;
      return transaction.apply(this, params);
    };
  });
  const writes = () => observer.evaluate(() => window.qaSealedWriteTransactions);
  await open(observer);
  expect(await inspect(observer)).toEqual(initial);
  expect(initial.target).toMatchObject({ kind: 'verified-empty', revision: 0 });
  expect(await end(observer)).toEqual({ completed: 0, abortedRequest: 0, legacyCalls: [] });
  expect(await writes()).toBe(0);

  // A fresh UI without the injected fault must do nothing until new consent.
  await preview(observer);
  expect(await inspect(observer)).toEqual(initial);
  expect(await writes()).toBe(0);
  await confirm(observer);
  await expect(status(observer)).toHaveText('Copy confirmed in the fictional destination.');
  expect(await writes()).toBe(1);
  expect(await end(observer)).toEqual({ completed: 1, abortedRequest: 0, legacyCalls: [] });
  const copied = {
    source: initial.source,
    target: {
      version: 1, kind: 'copied', profileId: 'fixture-target', generation: 'fixture-target-gen', revision: 1,
      source: { id: 'fixture-snapshot', generation: 'fixture-source-gen', revision: 1 },
      profile,
    },
  };
  expect(await inspect(observer)).toEqual(copied);

  await observer.reload();
  expect(await inspect(observer)).toEqual(copied);
  expect(await writes()).toBe(0);
  expect(await end(observer)).toEqual({ completed: 0, abortedRequest: 0, legacyCalls: [] });
});
