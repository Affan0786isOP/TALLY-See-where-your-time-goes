import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import type { Session } from '../../src/domain/session';

const TODAY = '2026-12-16';
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const BASELINE = 'Fictional baseline';
let server: ViteDevServer;
let cache: string;
let origin: string;

test.beforeAll(async () => {
  cache = await mkdtemp(join(tmpdir(), 'tally-fictional-transaction-vite-'));
  server = await createServer({
    root: ROOT, cacheDir: cache,
    server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false, watch: null },
    clearScreen: false,
  });
  await server.listen();
  const address = server.httpServer?.address() as AddressInfo | null;
  if (!address?.port) throw new Error('QA server did not obtain a loopback port.');
  origin = `http://127.0.0.1:${address.port}`;
});

test.afterAll(async () => {
  await server?.close();
  if (cache) await rm(cache, { recursive: true, force: true });
});

function locationFor(query = '', route = 'dashboard') {
  return origin + '/tests/qa/guarded-transaction-fixture.html' + query + '#/' + route;
}

const editor = (page: Page) => page.getByRole('dialog', { name: 'Add session' });

async function fill(page: Page, subject: string, topic: string) {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  await editor(page).getByLabel('Subject').fill(subject);
  await editor(page).getByLabel('Topic (optional)').fill(topic);
  await editor(page).getByLabel('Minutes studied').fill('01');
  await editor(page).getByRole('radio', { name: '4', exact: true }).check({ force: true });
  await expect(editor(page).getByLabel('Study date')).toHaveValue(TODAY);
}

async function submitTwice(page: Page) {
  await editor(page).getByRole('button', { name: 'Save session' }).evaluate((control: HTMLButtonElement) => {
    const form = control.form;
    if (!form) throw new Error('Real App save control missing form.');
    form.requestSubmit(control);
    form.requestSubmit(control);
  });
}

function inspect(page: Page) {
  return page.evaluate(() => window.qaInspectGuardedBrowser());
}

function diagnostic(page: Page) {
  return page.evaluate(() => ({
    openedAtRevision: window.qaFrozenOpenRevision,
    attempts: window.qaGuardedAttemptCount,
    decision: window.qaGuardedLastDecision,
  }));
}

function noRealWrites(page: Page) {
  return page.evaluate(() => ({
    primary: localStorage.getItem('tally.data'), recovery: localStorage.getItem('tally.recovery'),
    defaultWrites: window.qaForbiddenDefaultWrites,
  }));
}

async function expectDraft(page: Page, subject: string, topic: string) {
  await expect(editor(page).getByLabel('Subject')).toHaveValue(subject);
  await expect(editor(page).getByLabel('Topic (optional)')).toHaveValue(topic);
  await expect(editor(page).getByLabel('Minutes studied')).toHaveValue('01');
  await expect(editor(page).getByLabel('Study date')).toHaveValue(TODAY);
  await expect(editor(page).getByRole('radio', { name: '4', exact: true })).toBeChecked();
}

function keepObservedReceipt(raw: string | null) {
  if (!raw) throw new Error('Missing synthetic primary.');
  return JSON.parse(raw) as Session[];
}

async function instantGate(context: BrowserContext) {
  // Accept the runner synchronization callback without modifying study data.
  await context.exposeBinding('qaAfterBrowserReservation', () => undefined);
}

test('real fictional browser transactions: competing near-cap forms yield one durable acknowledgement', async ({ page, context }) => {
  const held: Array<{ page: Page; token: string; release: () => void }> = [];
  await context.exposeBinding('qaAfterBrowserReservation', ({ page }, token: string) =>
    new Promise<void>(release => { held.push({ page, token, release }); }));
  await page.goto(locationFor('?seed'));
  const peer = await context.newPage();
  const actors = [
    { page, label: '  First fictional draft  ', topic: '  First topic  ' },
    { page: peer, label: '  Second fictional draft  ', topic: '  Second topic  ' },
  ];
  // First mount finishes explicit fictional seed before the second tab reads.
  await fill(page, actors[0]!.label, actors[0]!.topic);
  await peer.goto(locationFor());
  await fill(peer, actors[1]!.label, actors[1]!.topic);
  expect((await diagnostic(page)).openedAtRevision).toBe(0);
  expect((await diagnostic(peer)).openedAtRevision).toBe(0);
  const initial = await inspect(page);

  await Promise.all([submitTwice(page), submitTwice(peer)]);
  await expect.poll(() => held.length).toBe(1);
  const owner = held[0]!;
  const winner = actors.find(actor => actor.page === owner.page)!;
  const loser = actors.find(actor => actor.page !== owner.page)!;
  try {
    await expect(editor(loser.page).getByRole('alert')).toHaveText(/could not be saved/);
    await expectDraft(loser.page, loser.label, loser.topic);
    await expect(winner.page.getByText('Saving session…', { exact: true })).toBeVisible();
    await expect(winner.page.getByText(/Session saved ·/)).toHaveCount(0);
    expect(await diagnostic(loser.page)).toEqual({ openedAtRevision: 0, attempts: 1, decision: 'receipt-pending' });
    expect((await diagnostic(winner.page)).attempts).toBe(1);
    expect(await inspect(loser.page)).toMatchObject({
      raw: initial.raw, receipt: { kind: 'pending', revision: 0, writeToken: owner.token },
    });
  } finally {
    owner.release();
  }

  await expect(editor(winner.page)).toBeHidden();
  await expect(winner.page.getByText(`Session saved · ${winner.label.trim()} · 1 min`, { exact: true })).toBeVisible();
  await expect(loser.page.getByText(/Session saved ·/)).toHaveCount(0);
  expect(await diagnostic(winner.page)).toEqual({ openedAtRevision: 0, attempts: 1, decision: 'committed' });

  const observer = await context.newPage();
  await observer.goto(locationFor('', 'history'));
  await expect(observer.locator('.history-subject').getByText(winner.label.trim(), { exact: true })).toBeVisible();
  await expect(observer.locator('.history-subject').getByText(loser.label.trim(), { exact: true })).toHaveCount(0);
  expect((await diagnostic(observer)).openedAtRevision).toBe(1);
  const observed = await inspect(observer);
  expect(observed.receipt).toMatchObject({ kind: 'ready', revision: 1, writeToken: owner.token });
  const rows = keepObservedReceipt(observed.raw);
  expect(rows.map(row => [row.subject, row.minutes])).toEqual([[BASELINE, 1439], [winner.label.trim(), 1]]);
  expect(rows[1]).toMatchObject({ topic: winner.topic.trim(), confidence: 4, studyDate: TODAY });
  for (const tab of [page, peer, observer]) {
    expect(await noRealWrites(tab)).toEqual({ primary: null, recovery: null, defaultWrites: [] });
  }
});

test('pre-submit stale editor is refused even though it originally passed cap validation', async ({ page, context }) => {
  await instantGate(context);
  await page.goto(locationFor('?seed'));
  await fill(page, 'Fictional winner', 'Before stale submit');
  const peer = await context.newPage();
  await peer.goto(locationFor());
  await fill(peer, '  Stale profile draft  ', '  Keep stale notes  ');
  expect((await diagnostic(peer)).openedAtRevision).toBe(0);

  await submitTwice(page);
  await expect(page.getByText('Session saved · Fictional winner · 1 min', { exact: true })).toBeVisible();
  await submitTwice(peer);
  await expect(editor(peer).getByRole('alert')).toHaveText(/could not be saved/);
  await expectDraft(peer, '  Stale profile draft  ', '  Keep stale notes  ');
  expect(await diagnostic(peer)).toEqual({ openedAtRevision: 0, attempts: 1, decision: 'stale-draft' });
  expect(await noRealWrites(peer)).toEqual({ primary: null, recovery: null, defaultWrites: [] });
});

test('after-primary fault withholds acknowledgement, refuses replay and survives a fresh mount unmodified', async ({ page, context }) => {
  await instantGate(context);
  await page.goto(locationFor('?seed&fault=after-primary'));
  await fill(page, '  Unconfirmed fictional draft  ', '  Preserve after fault  ');
  await submitTwice(page);
  await expect(editor(page).getByRole('alert')).toHaveText(/could not confirm/);
  await expectDraft(page, '  Unconfirmed fictional draft  ', '  Preserve after fault  ');
  const residue = await inspect(page);
  expect(residue.receipt).toMatchObject({ kind: 'pending', revision: 0 });
  expect(keepObservedReceipt(residue.raw).map(row => row.subject)).toEqual([BASELINE, 'Unconfirmed fictional draft']);
  await submitTwice(page);
  await expect(editor(page).getByRole('alert')).toHaveText(/could not confirm/);
  expect(await diagnostic(page)).toEqual({ openedAtRevision: 0, attempts: 1, decision: 'unconfirmed' });
  await expect(page.getByText(/Session saved ·/)).toHaveCount(0);

  const observer = await context.newPage();
  await observer.goto(locationFor());
  await expect(observer.getByRole('alert')).toHaveText('Fictional profile is unconfirmed. The editor did not open.');
  await expect(observer.getByRole('button', { name: 'Add session' })).toHaveCount(0);
  expect(await inspect(observer)).toEqual(residue);
  for (const tab of [page, observer]) {
    expect(await noRealWrites(tab)).toEqual({ primary: null, recovery: null, defaultWrites: [] });
  }
});

test('bounded deadline releases the form but cannot let a late owner advance primary or receipt', async ({ page, context }) => {
  const held: Array<() => void> = [];
  await context.exposeBinding('qaAfterBrowserReservation', () =>
    new Promise<void>(resolve => { held.push(resolve); }));
  await page.goto(locationFor('?seed'));
  await fill(page, '  Deadline fictional draft  ', '  Keep deadline draft  ');
  await page.clock.install();
  await submitTwice(page);
  await expect.poll(() => held.length).toBe(1);
  const reserved = await inspect(page);
  expect(reserved.receipt).toMatchObject({ kind: 'pending', revision: 0 });
  expect(keepObservedReceipt(reserved.raw).map(row => row.subject)).toEqual([BASELINE]);
  try {
    await page.clock.fastForward(10_100);
    await expect(editor(page).getByRole('alert')).toHaveText(/could not confirm/);
    await expectDraft(page, '  Deadline fictional draft  ', '  Keep deadline draft  ');
    await expect(editor(page).getByRole('button', { name: 'Cancel' })).not.toHaveAttribute('aria-disabled', 'true');
    expect(await diagnostic(page)).toEqual({ openedAtRevision: 0, attempts: 1, decision: 'unconfirmed' });
  } finally {
    held[0]!();
  }
  await expect.poll(() => page.evaluate(() => window.qaGuardedFinishedCount)).toBe(1);
  const observer = await context.newPage();
  await observer.goto(locationFor());
  await expect(observer.getByRole('alert')).toHaveText('Fictional profile is unconfirmed. The editor did not open.');
  expect(await inspect(observer)).toEqual(reserved);
  expect(await noRealWrites(observer)).toEqual({ primary: null, recovery: null, defaultWrites: [] });
});

test('editor-open read binds a newer receipt than mount; a later profile replacement refuses exact dirty draft', async ({ page, context }) => {
  let reservations = 0;
  await context.exposeBinding('qaAfterBrowserReservation', () => { reservations++; });
  const earlier = await context.newPage();
  await earlier.goto(locationFor('?seed&change-profile'));
  await fill(earlier, 'Committed before actual editor opening', 'Fixture row before opening');

  // Track only the later page's own writes for diagnostics. Neither hook changes
  // read values or the independent tab's real fictional data mutations.
  await page.addInitScript(() => {
    const log: string[] = [];
    window.qaEditorMutationLog = log;
    const set = Storage.prototype.setItem;
    const remove = Storage.prototype.removeItem;
    const clearRaw = Storage.prototype.clear;
    const put = IDBObjectStore.prototype.put;
    const addItem = IDBObjectStore.prototype.add;
    const deleteItem = IDBObjectStore.prototype.delete;
    const clearItems = IDBObjectStore.prototype.clear;
    Storage.prototype.setItem = function (name, value) {
      if (this === localStorage && name === 'qa:fictional-guarded-app-rows') log.push('primary:set');
      return set.call(this, name, value);
    };
    Storage.prototype.removeItem = function (name) {
      if (this === localStorage && name === 'qa:fictional-guarded-app-rows') log.push('primary:remove');
      return remove.call(this, name);
    };
    Storage.prototype.clear = function () {
      if (this === localStorage) log.push('primary:clear');
      return clearRaw.call(this);
    };
    IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore['put']>) {
      if (this.transaction.db.name === 'qa:fictional-guarded-app-db') log.push('receipt:put');
      return put.apply(this, args);
    };
    IDBObjectStore.prototype.add = function (...args: Parameters<IDBObjectStore['add']>) {
      if (this.transaction.db.name === 'qa:fictional-guarded-app-db') log.push('receipt:add');
      return addItem.apply(this, args);
    };
    IDBObjectStore.prototype.delete = function (...args: Parameters<IDBObjectStore['delete']>) {
      if (this.transaction.db.name === 'qa:fictional-guarded-app-db') log.push('receipt:delete');
      return deleteItem.apply(this, args);
    };
    IDBObjectStore.prototype.clear = function () {
      if (this.transaction.db.name === 'qa:fictional-guarded-app-db') log.push('receipt:clear');
      return clearItems.call(this);
    };
  });
  await page.goto(locationFor('?editor-scope'));
  await expect(page.getByRole('button', { name: 'Add session', exact: true }).first()).toBeVisible();
  expect(await page.evaluate(() => ({
    mounted: window.qaMountedFixtureRevision, bound: window.qaFrozenOpenRevision,
  }))).toEqual({ mounted: 0, bound: undefined });
  await expect(editor(page)).toHaveCount(0);

  // The App mounted from revision zero. Its actual native Add action must bind
  // to a separate verified revision-one read, not the shell's mount snapshot.
  await submitTwice(earlier);
  await expect(earlier.getByText('Session saved · Committed before actual editor opening · 1 min', { exact: true })).toBeVisible();
  expect(reservations).toBe(1);
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  await expect(editor(page)).toBeVisible();
  expect(await page.evaluate(() => ({
    mounted: window.qaMountedFixtureRevision, bound: window.qaFrozenOpenRevision, generation: window.qaFrozenOpenGeneration,
    writes: window.qaEditorMutationLog,
  }))).toEqual({ mounted: 0, bound: 1, generation: 'fictional-qa-generation', writes: [] });

  const previousDay = '2026-12-15';
  await editor(page).getByLabel('Subject').fill('  Keep the exact stale draft  ');
  await editor(page).getByLabel('Topic (optional)').fill('  Keep the exact notes  ');
  await editor(page).getByLabel('Minutes studied').fill('01');
  await editor(page).getByLabel('Study date').fill(previousDay);
  await editor(page).getByRole('radio', { name: '4', exact: true }).check({ force: true });
  const exact = async () => {
    await expect(editor(page).getByLabel('Subject')).toHaveValue('  Keep the exact stale draft  ');
    await expect(editor(page).getByLabel('Topic (optional)')).toHaveValue('  Keep the exact notes  ');
    await expect(editor(page).getByLabel('Minutes studied')).toHaveValue('01');
    await expect(editor(page).getByLabel('Study date')).toHaveValue(previousDay);
    await expect(editor(page).getByRole('radio', { name: '4', exact: true })).toBeChecked();
  };

  // Explicit, synthetic replacement of QA keys by a different tab, not a
  // production reset/copy flow. Preserve this fully observed new generation.
  await earlier.evaluate(() => window.qaReplaceFictionalProfile());
  const replaced = await inspect(earlier);
  expect(replaced).toMatchObject({ raw: '[]', receipt: { kind: 'ready', revision: 0, generation: 'fictional-qa-replacement' } });
  await submitTwice(page);
  await expect(editor(page).getByRole('alert')).toHaveText(/could not be saved/);
  await exact();
  await submitTwice(page);
  await expect(editor(page).getByRole('alert')).toHaveText(/could not be saved/);
  await exact();
  await expect(page.getByText(/Session saved ·/)).toHaveCount(0);
  expect(reservations).toBe(1);
  expect(await diagnostic(page)).toEqual({ openedAtRevision: 1, attempts: 1, decision: 'stale-draft' });
  expect(await page.evaluate(() => window.qaEditorMutationLog)).toEqual([]);

  const observer = await context.newPage();
  await observer.goto(locationFor());
  await expect(observer.getByRole('button', { name: 'Add session', exact: true }).first()).toBeVisible();
  expect(await observer.evaluate(() => window.qaFrozenOpenGeneration)).toBe('fictional-qa-replacement');
  const observed = await inspect(observer);
  expect(observed.raw).toBe(replaced.raw);
  expect(JSON.stringify(observed.receipt)).toBe(JSON.stringify(replaced.receipt));
  expect(await noRealWrites(page)).toEqual({ primary: null, recovery: null, defaultWrites: [] });
  expect(await noRealWrites(observer)).toEqual({ primary: null, recovery: null, defaultWrites: [] });
});
