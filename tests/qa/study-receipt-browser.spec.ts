import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import ts from 'typescript';

type QaModule = typeof import('./study-receipt-browser-fixture');
type Completion = Awaited<ReturnType<QaModule['complete']>>;
type Proof = Extract<Completion, { kind: 'finalize' }>['proof'];

let server: Server;
let origin: string;
const FIXTURE = '/synthetic-study-receipt-fixture.js';
const PROTOCOL = '/synthetic-study-receipt-protocol.js';
const BASE = 'fictional:original';
const AFTER = 'fictional:new';
const FOREIGN = 'fictional:legacy-change';

test.beforeAll(async () => {
  server = createServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end('<!doctype html><title>Synthetic receipt QA</title><p>Fictional records only.</p>');
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No HTTP fixture port.');
  origin = `http://127.0.0.1:${address.port}`;
});

test.afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

async function installRoutes(context: BrowserContext) {
  for (const [target, url] of [
    [FIXTURE, new URL('./study-receipt-browser-fixture.ts', import.meta.url)],
    [PROTOCOL, new URL('../../src/storage/studyWriteReceipt.ts', import.meta.url)],
  ] as const) {
    const source = await readFile(url, 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
    });
    await context.route(origin + target, route => route.fulfill({
      contentType: 'application/javascript; charset=utf-8', status: 200, body: outputText,
    }));
  }
}

async function open(page: Page) {
  await page.goto(origin);
}

async function start(context: BrowserContext, page: Page) {
  await installRoutes(context);
  await open(page);
  await page.evaluate(async (modulePath) => (await import(modulePath) as QaModule).seed(), FIXTURE);
  const peer = await context.newPage();
  await open(peer);
  return peer;
}

async function get(page: Page) {
  return page.evaluate(async (modulePath) => (await import(modulePath) as QaModule).state(), FIXTURE);
}

async function reserve(
  page: Page, token: string, next: string, options?: Parameters<QaModule['reserve']>[2],
) {
  return page.evaluate(async ({ modulePath, token, next, options }) =>
    (await import(modulePath) as QaModule).reserve(token, next, options), { modulePath: FIXTURE, token, next, options });
}

async function write(page: Page, token: string, next: string) {
  await page.evaluate(async ({ modulePath, token, next }) =>
    (await import(modulePath) as QaModule).writePrimary(token, next), { modulePath: FIXTURE, token, next });
}

async function replace(page: Page, next: string) {
  await page.evaluate(async ({ modulePath, next }) =>
    (await import(modulePath) as QaModule).replaceRaw(next), { modulePath: FIXTURE, next });
}

async function finish(page: Page, token: string, abort = false) {
  return page.evaluate(async ({ modulePath, token, abort }) =>
    (await import(modulePath) as QaModule).complete(token, abort), { modulePath: FIXTURE, token, abort });
}

async function acknowledge(page: Page, proof: Proof) {
  return page.evaluate(async ({ modulePath, proof }) =>
    (await import(modulePath) as QaModule).ack(proof), { modulePath: FIXTURE, proof });
}

test('two tabs: one durable reservation, one acknowledgement, exact final trace', async ({ context, page }) => {
  const peer = await start(context, page);
  const actors = [{ tab: page, token: 'A' }, { tab: peer, token: 'B' }];
  const contenders = new Set<Page>();
  let release!: () => void;
  const barrier = new Promise<void>(resolve => { release = resolve; });
  await context.exposeBinding('arriveAtReceiptRace', async ({ page: actor }) => {
    contenders.add(actor);
    if (contenders.has(page) && contenders.has(peer)) release();
    await barrier;
  });
  const maybe = await Promise.all(actors.map(({ tab, token }) => tab.evaluate(async ({ modulePath, token, next }) => {
    const qa = await import(modulePath) as QaModule;
    await (window as typeof window & { arriveAtReceiptRace: () => Promise<void> }).arriveAtReceiptRace();
    return qa.reserve(token, next);
  }, { modulePath: FIXTURE, token, next: AFTER })));
  expect(contenders.size).toBe(2);
  expect(maybe.filter(result => result.kind === 'reserve')).toHaveLength(1);
  expect(maybe.filter(result => result.kind !== 'reserve')).toEqual([{ kind: 'blocked', reason: 'receipt-pending' }]);
  const winner = actors[maybe.findIndex(result => result.kind === 'reserve')];
  if (!winner) throw new Error('No writer won the QA race.');
  const loser = actors.find(actor => actor !== winner);
  if (!loser) throw new Error('No losing actor in QA race.');

  const trace = [await get(winner.tab)];
  await write(winner.tab, winner.token, AFTER);
  trace.push(await get(winner.tab));
  const completed = await finish(winner.tab, winner.token);
  if (completed.kind !== 'finalize') throw new Error('Winner could not finalize the QA race.');
  const ack = await acknowledge(winner.tab, completed.proof);
  const observer = await context.newPage();
  await open(observer);
  trace.push(await get(observer));
  const pending = {
    version: 1, kind: 'pending', generation: 'qa-generation', revision: 0,
    fingerprint: BASE, nextFingerprint: AFTER, writeToken: winner.token,
  };
  expect(trace).toEqual([
    { receipt: pending, raw: BASE },
    { receipt: pending, raw: AFTER },
    { receipt: completed.next, raw: AFTER },
  ]);
  expect(ack).toEqual({ kind: 'acknowledged', stamp: { generation: 'qa-generation', revision: 1, fingerprint: AFTER } });
  // Take the current durable stamp but intentionally reuse a cached pre-image;
  // this is injected staleness, not a claim about spontaneous browser cache delivery.
  expect(await reserve(loser.tab, 'B-late', 'fictional:second', {
    expectedRevision: 1, expectedFingerprint: AFTER, cachedPreimage: BASE,
  })).toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
  expect(await get(observer)).toEqual(trace[2]);
});

test('writer closes after primary: pending stays blocked even after a rollback-looking value', async ({ context, page }) => {
  const peer = await start(context, page);
  const reserved = await reserve(page, 'closer', AFTER);
  expect(reserved).toMatchObject({ kind: 'reserve' });
  await write(page, 'closer', AFTER);
  await page.close();
  const observer = await context.newPage();
  await open(observer);
  const pending = (await get(observer)).receipt;
  expect(await get(observer)).toEqual({ receipt: pending, raw: AFTER });
  expect(await reserve(peer, 'second', 'fictional:other')).toEqual({ kind: 'blocked', reason: 'receipt-pending' });
  await replace(observer, BASE);
  await observer.reload();
  expect(await get(observer)).toEqual({ receipt: pending, raw: BASE });
  expect(await reserve(observer, 'third', 'fictional:other')).toEqual({ kind: 'blocked', reason: 'receipt-pending' });
  expect(await get(observer)).toEqual({ receipt: pending, raw: BASE });
});

test('final IDB transaction abort: primary may be written but receipt remains pending', async ({ context, page }) => {
  await start(context, page);
  expect(await reserve(page, 'aborter', AFTER)).toMatchObject({ kind: 'reserve' });
  await write(page, 'aborter', AFTER);
  await expect(finish(page, 'aborter', true)).rejects.toThrow(/QA transaction aborted/i);
  const observer = await context.newPage();
  await open(observer);
  const observed = await get(observer);
  expect(observed).toMatchObject({ receipt: { kind: 'pending', writeToken: 'aborter' }, raw: AFTER });
  expect(await reserve(observer, 'later', 'fictional:other')).toEqual({ kind: 'blocked', reason: 'receipt-pending' });
  expect(await get(observer)).toEqual(observed);
});

test('observed legacy mutation withholds acknowledgement and preserves both evidence sources', async ({ context, page }) => {
  const peer = await start(context, page);
  expect(await reserve(page, 'cooperating', AFTER)).toMatchObject({ kind: 'reserve' });
  await write(page, 'cooperating', AFTER);
  const completed = await finish(page, 'cooperating');
  if (completed.kind !== 'finalize') throw new Error('Expected final receipt.');
  await replace(peer, FOREIGN);
  const observer = await context.newPage();
  await open(observer);
  expect(await get(observer)).toEqual({ receipt: completed.next, raw: FOREIGN });
  expect(await acknowledge(observer, completed.proof)).toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
  expect(await get(observer)).toEqual({ receipt: completed.next, raw: FOREIGN });
});
