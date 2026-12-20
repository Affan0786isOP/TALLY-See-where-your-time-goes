import { expect, test, type Page } from '@playwright/test';

const entry = '/tests/qa/authority-copy-fixture.html';
async function open(page: Page) {
  await page.goto(entry);
  await page.waitForFunction(() => !!window.tallyAuthorityCopyQa);
}
const seed = (page: Page) => page.evaluate(() => window.tallyAuthorityCopyQa.seed());
const target = (page: Page) => page.evaluate(() => window.tallyAuthorityCopyQa.readTarget());
const state = (page: Page) => page.evaluate(() => window.tallyAuthorityCopyQa.state());
const start = (page: Page) => page.evaluate(() => window.tallyAuthorityCopyQa.preview());
async function preview(page: Page) {
  const result = await start(page);
  if (result.status !== 'preview') throw new Error(result.reason);
  return result;
}
const confirm = (page: Page, id: string, consent = 'COPY') =>
  page.evaluate(({ id, consent }) => window.tallyAuthorityCopyQa.confirm(id, consent), { id, consent });

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.authorityCopyLegacyTouches = [];
    const check = (key: string) => {
      if (key !== 'tally.data' && key !== 'tally.recovery') return;
      window.authorityCopyLegacyTouches.push(key);
      throw new Error('QA must never access actual app storage keys.');
    };
    const read = Storage.prototype.getItem;
    const write = Storage.prototype.setItem;
    const remove = Storage.prototype.removeItem;
    Storage.prototype.getItem = function(key) { check(key); return read.call(this, key); };
    Storage.prototype.setItem = function(key, value) { check(key); return write.call(this, key, value); };
    Storage.prototype.removeItem = function(key) { check(key); return remove.call(this, key); };
    Storage.prototype.clear = function() { throw new Error('QA must never clear the origin.'); };
  });
});

test('explicit one-time confirmation has an exact fresh source check and fresh atomic destination readback', async ({ page, context }) => {
  await open(page);
  await seed(page);
  const raw = (await state(page)).raw;
  const destinationExists = () => page.evaluate(async () =>
    (await indexedDB.databases()).some(db => db.name === 'tally.qa.study-authority.isolated-explicit-copy'));
  expect(await destinationExists()).toBe(false);
  const intended = await preview(page);
  expect(intended).toMatchObject({ sessions: 1, exams: 1, goalMinutes: 60, theme: 'dark' });
  expect(await target(page)).toEqual({ status: 'uninitialized' });
  expect(await confirm(page, intended.id, 'copy')).toEqual({ status: 'refused', reason: 'invalid-confirmation' });
  expect((await state(page)).attempted).toBe(0);
  expect(await destinationExists()).toBe(false);
  expect(await confirm(page, intended.id)).toEqual({ status: 'copied', destinationProfile: intended.id });
  expect(await destinationExists()).toBe(true);
  expect(await confirm(page, intended.id)).toEqual({ status: 'refused', reason: 'preview-required' });
  const observer = await context.newPage();
  await open(observer);
  const fresh = await target(observer);
  const data = await observer.evaluate(() => window.tallyAuthorityCopyQa.fixtureData);
  expect(fresh).toEqual({ status: 'committed', value: { version: 1, stamp: { profile: intended.id, epoch: 0, revision: 0 }, data, receipts: [] } });
  expect(await state(page)).toEqual({
    raw, attempted: 1, completed: 1,
    events: ['read-source', 'read-destination', 'read-destination', 'read-source', 'initialize', 'read-destination', 'read-source'],
  });
  expect(await page.evaluate(() => window.authorityCopyLegacyTouches)).toEqual([]);
  expect(await observer.evaluate(() => window.authorityCopyLegacyTouches)).toEqual([]);
});

for (const changed of ['bytes', 'recovery'] as const) {
  test(`refuses changed source ${changed} from another tab with no destination initialization`, async ({ page, context }) => {
    await open(page);
    await seed(page);
    const intended = await preview(page);
    const peer = await context.newPage();
    await open(peer);
    await peer.evaluate(changed => {
      if (changed === 'bytes') window.tallyAuthorityCopyQa.drift();
      else window.tallyAuthorityCopyQa.recovery();
    }, changed);
    const raw = (await state(peer)).raw;
    expect(await confirm(page, intended.id)).toEqual({ status: 'refused', reason: 'source-changed' });
    expect(await target(peer)).toEqual({ status: 'uninitialized' });
    expect(await state(page)).toMatchObject({ raw, attempted: 0, completed: 0 });
    expect(await page.evaluate(() => window.authorityCopyLegacyTouches)).toEqual([]);
  });
}

test('filled destination or concurrent explicit contenders never merge or overwrite', async ({ page, context }) => {
  await open(page);
  await seed(page);
  const raw = (await state(page)).raw;
  const first = await preview(page);
  const peer = await context.newPage();
  await open(peer);
  const second = await preview(peer);
  const results = await Promise.all([confirm(page, first.id), confirm(peer, second.id)]);
  const winner = results.find(result => result.status === 'copied');
  expect(winner).toBeDefined();
  expect(results).toContainEqual({ status: 'refused', reason: 'destination-not-empty' });
  expect(await target(page)).toMatchObject({ status: 'committed', value: { stamp: { profile: winner?.destinationProfile }, receipts: [] } });
  const saved = await target(page);
  expect(await start(page)).toEqual({ status: 'refused', reason: 'destination-not-empty' });
  expect(await target(page)).toEqual(saved);
  expect((await state(page)).raw).toBe(raw);
  expect(await page.evaluate(() => window.authorityCopyLegacyTouches)).toEqual([]);
});

test('interrupted acknowledgement refuses success even if destination committed; reload never replays', async ({ page, context }) => {
  await open(page);
  await seed(page);
  const raw = (await state(page)).raw;
  const intended = await preview(page);
  await page.evaluate(() => window.tallyAuthorityCopyQa.selectFault('lose-ack'));
  expect(await confirm(page, intended.id)).toEqual({ status: 'refused', reason: 'copy-unconfirmed' });
  expect(await state(page)).toMatchObject({ raw, attempted: 1, completed: 0 });
  expect(await confirm(page, intended.id)).toEqual({ status: 'refused', reason: 'preview-required' });
  const restarted = await context.newPage();
  await open(restarted);
  expect(await target(restarted)).toMatchObject({
    status: 'committed', value: { stamp: { profile: intended.id, epoch: 0, revision: 0 }, receipts: [] },
  });
  expect(await start(restarted)).toEqual({ status: 'refused', reason: 'destination-not-empty' });
  expect(await state(restarted)).toMatchObject({ raw, attempted: 0, completed: 0 });
  expect(await restarted.evaluate(() => window.authorityCopyLegacyTouches)).toEqual([]);
});

test('drift in cross-store gap after source check does not activate or delete isolated initialized target', async ({ page }) => {
  await open(page);
  await seed(page);
  const raw = (await state(page)).raw!;
  const intended = await preview(page);
  await page.evaluate(() => window.tallyAuthorityCopyQa.selectFault('source-drift-after-check'));
  expect(await confirm(page, intended.id)).toEqual({ status: 'refused', reason: 'source-changed-after-write' });
  expect(await state(page)).toMatchObject({ raw: raw + ' ', attempted: 1, completed: 0 });
  expect(await target(page)).toMatchObject({ status: 'committed', value: { stamp: { profile: intended.id, revision: 0 } } });
  expect(await start(page)).toEqual({ status: 'refused', reason: 'destination-not-empty' });
  expect(await page.evaluate(() => window.authorityCopyLegacyTouches)).toEqual([]);
});
