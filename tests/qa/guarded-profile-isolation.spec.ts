import { createHash } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { createServer, type Plugin, type ViteDevServer } from 'vite';
import type { Session } from '../../src/domain/session';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const LEGACY_SHA = '24e5a4f3eef8b551018aec0ab643b629047e5dfb';
const LEGACY_PREFIX = '/qa-legacy/';
const TODAY = '2026-12-16';
const PREVIOUS_DAY = '2026-12-15';
const OLD_SEED: Session = {
  id: '26cfac9e-03d6-44d7-a428-b4d61cd13c09', createdAt: 1, studyDate: TODAY,
  subject: 'Fictional old recovery seed', minutes: 7, confidence: 4,
};
const LEGACY_BACKUP = JSON.stringify({ sessions: [OLD_SEED], goalMinutes: 600, theme: 'system' });

test('a pre-existing legacy tab and its reopened app cannot modify the copied v2 profile', async ({ page, context, browserName }) => {
  await page.goto(origin + '/tests/qa/study-authority-fixture.html');
  const original = JSON.stringify({ schemaVersion: 1, sessions: [OLD_SEED], goalMinutes: 600, theme: 'system', exams: [], timer: null });
  await page.evaluate(raw => localStorage.setItem('tally.data', raw), original);
  const old = await context.newPage();
  await old.clock.setFixedTime(new Date(TODAY + 'T12:00:00+05:30'));
  await old.goto(origin + LEGACY_PREFIX + '#/dashboard');
  await expect(old.getByRole('region', { name: 'Sample data and reset' })).toBeVisible();
  const lifecycle = browserName === 'chromium' ? await context.newCDPSession(old) : null;
  if (lifecycle) {
    // Suspend this legacy renderer across the copy. This proves a paused
    // writer can resume, without claiming a particular OS lifecycle event.
    await lifecycle.send('Debugger.enable');
    const paused = new Promise<void>(resolve => lifecycle.once('Debugger.paused', () => resolve()));
    void lifecycle.send('Runtime.evaluate', { expression: 'debugger; window.qaLegacyResumed = true' });
    await paused;
  }
  const paths = { copy: '/src/storage/legacyCopy.ts', database: '/src/storage/profileDatabase.ts' };
  const result = await page.evaluate(async paths => {
    const { prepareLegacyCopy } = await import(paths.copy);
    const copy = prepareLegacyCopy(indexedDB, localStorage, () => crypto.randomUUID());
    const preview = await copy.preview();
    if (preview.status !== 'preview') return preview;
    return copy.confirm(preview.id, 'COPY');
  }, paths);
  expect(result.status).toBe('copied');
  const read = () => page.evaluate(async path => {
    const { createProfileDatabase } = await import(path);
    return createProfileDatabase(indexedDB).read();
  }, paths.database);
  const stable = await read();
  expect(stable).toMatchObject({ status: 'committed', value: { version: 2, data: { sessions: [OLD_SEED] } } });
  if (lifecycle) {
    await lifecycle.send('Debugger.resume');
    await expect.poll(() => old.evaluate(() => Reflect.get(window, 'qaLegacyResumed'))).toBe(true);
    await lifecycle.detach();
  }
  expect(await inspectLegacy(old)).toEqual({ primary: original, recovery: null });
  await add(old, 'Old tab only', '10');
  expect(await read()).toEqual(stable);
  await old.close();
  await page.evaluate(raw => localStorage.setItem('tally.data', raw), LEGACY_BACKUP);
  const reopened = await context.newPage();
  await reopened.goto(origin + LEGACY_PREFIX + '#/dashboard');
  const controls = reopened.getByRole('region', { name: 'Sample data and reset' });
  await expect(controls).toBeVisible();
  expect((await inspectLegacy(reopened)).recovery).toBe(LEGACY_BACKUP);
  expect(await read()).toEqual(stable);
  await controls.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await reopened.getByRole('dialog', { name: 'Clear all data?' }).getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(reopened.getByRole('status')).toContainText('All data cleared');
  expect(await inspectLegacy(reopened)).toEqual({ primary: null, recovery: null });
  await page.reload();
  expect(await read()).toEqual(stable);
});

let server: ViteDevServer;
let cache: string;
let origin: string;
let bundleProof: Record<string, string>;

const digest = (body: Buffer) => createHash('sha256').update(body).digest('hex');

async function buildLegacyMiddleware(dist: string): Promise<Plugin> {
  // Load only explicit build assets into this opted-in loopback server. Do not
  // resolve filesystem paths from browser request data.
  const resources = new Map<string, { content: Buffer; type: string }>();
  const index = await readFile(resolve(dist, 'index.html'));
  const html = index.toString();
  const script = html.match(/src="(\/qa-legacy\/assets\/[^"]+\.js)"/)?.[1];
  if (!script) throw new Error('The v1.2.1 build must use VITE_BASE=/qa-legacy/.');
  resources.set(LEGACY_PREFIX, { content: index, type: 'text/html; charset=utf-8' });
  const typeFor = (name: string) => name.endsWith('.js') ? 'text/javascript' :
    name.endsWith('.css') ? 'text/css' : name.endsWith('.woff2') ? 'font/woff2' : 'text/plain';
  for (const directory of ['assets', 'fonts'] as const) {
    for (const file of await readdir(resolve(dist, directory), { withFileTypes: true })) {
      if (file.isFile()) resources.set(LEGACY_PREFIX + directory + '/' + file.name, {
        content: await readFile(resolve(dist, directory, file.name)), type: typeFor(file.name),
      });
    }
  }
  resources.set(LEGACY_PREFIX + 'favicon.svg', {
    content: await readFile(resolve(dist, 'favicon.svg')), type: 'image/svg+xml',
  });
  const asset = resources.get(script);
  if (!asset) throw new Error('Could not locate the v1.2.1 build entry.');
  bundleProof = { expectedSource: LEGACY_SHA, indexSha256: digest(index), scriptSha256: digest(asset.content) };
  return {
    name: 'guarded-profile-isolation-legacy-static',
    configureServer(dev) {
      dev.middlewares.use((request, response, next) => {
        const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
        if (!path.startsWith(LEGACY_PREFIX)) { next(); return; }
        const file = resources.get(path);
        response.writeHead(file ? 200 : 404, {
          'content-type': file?.type ?? 'text/plain', 'cache-control': 'no-store',
        });
        response.end(file?.content ?? 'Unknown legacy QA asset');
      });
    },
  };
}

test.beforeAll(async () => {
  const dist = process.env.TALLY_LEGACY_ISOLATION_DIST?.trim();
  if (!dist) throw new Error('Provide an exact v1.2.1 build ' + LEGACY_SHA + ' as TALLY_LEGACY_ISOLATION_DIST.');
  cache = await mkdtemp(join(tmpdir(), 'tally-profile-isolation-vite-'));
  const legacy = await buildLegacyMiddleware(dist);
  server = await createServer({
    root: ROOT, cacheDir: cache, plugins: [legacy],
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

const subject = (page: Page, name: string) => page.locator('.history-subject').getByText(name, { exact: true });
const qa = (route: 'dashboard' | 'history', query = '') => origin + '/tests/qa/guarded-transaction-fixture.html' + query + '#/' + route;

async function add(page: Page, name: string, minutes: string, date = TODAY) {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  const form = page.getByRole('dialog', { name: 'Add session' });
  await form.getByLabel('Subject').fill(name);
  await form.getByLabel('Minutes studied').fill(minutes);
  if (date !== TODAY) await form.getByLabel('Study date').fill(date);
  await form.getByRole('radio', { name: '4', exact: true }).check({ force: true });
  await expect(form.getByLabel('Study date')).toHaveValue(date);
  await form.getByRole('button', { name: 'Save session' }).click();
  await expect(form).toBeHidden();
  await expect(page.getByRole('status').getByText(`Session saved · ${name} · ${Number(minutes)} min`, { exact: true })).toBeVisible();
}

function inspectCandidate(page: Page) {
  return page.evaluate(async () => {
    const { raw, receipt } = await window.qaInspectGuardedBrowser();
    // The receipt is structured-clone data; these are exact serialized contents,
    // not a claim about the browser database's private on-disk representation.
    return { raw, receiptBytes: JSON.stringify(receipt) };
  });
}

function inspectLegacy(page: Page) {
  return page.evaluate(() => ({
    primary: localStorage.getItem('tally.data'),
    recovery: localStorage.getItem('tally.recovery'),
  }));
}

function receiptRevision(value: Awaited<ReturnType<typeof inspectCandidate>>) {
  if (!value.receiptBytes) throw new Error('Expected a recorded candidate receipt.');
  return (JSON.parse(value.receiptBytes) as { revision: number }).revision;
}

test('exact legacy App on the same origin adds and clears only its own fictional profile', async ({ page, context, browser }, testInfo) => {
  await context.exposeBinding('qaAfterBrowserReservation', () => undefined);
  await page.goto(qa('dashboard', '?seed'));
  await add(page, 'Candidate first', '1');
  const stable = await inspectCandidate(page);
  expect(receiptRevision(stable)).toBe(1);
  expect(stable.raw).toContain('Candidate first');
  expect(await inspectLegacy(page)).toEqual({ primary: null, recovery: null });

  // Only this fresh context receives synthetic old bytes. The actual v1.2.1
  // startup then makes its own recovery copy through its original code.
  await page.evaluate(raw => localStorage.setItem('tally.data', raw), LEGACY_BACKUP);
  const legacy = await context.newPage();
  await legacy.clock.setFixedTime(new Date(TODAY + 'T12:00:00+05:30'));
  await legacy.goto(origin + LEGACY_PREFIX + '#/dashboard');
  expect(new URL(legacy.url()).origin).toBe(new URL(page.url()).origin);
  const controls = legacy.getByRole('region', { name: 'Sample data and reset' });
  await expect(controls).toBeVisible();
  expect((await inspectLegacy(legacy)).recovery).toBe(LEGACY_BACKUP);

  await add(legacy, 'Legacy native addition', '15');
  const afterAdd = await inspectLegacy(legacy);
  expect(afterAdd.primary).toContain('Legacy native addition');
  expect(afterAdd.primary).not.toContain('Candidate first');
  expect(afterAdd.recovery).toBe(LEGACY_BACKUP);
  expect(await inspectCandidate(page)).toEqual(stable);

  const observer = await context.newPage();
  await observer.goto(qa('history'));
  await expect(subject(observer, 'Candidate first')).toBeVisible();
  await expect(subject(observer, 'Legacy native addition')).toHaveCount(0);
  expect(await inspectCandidate(observer)).toEqual(stable);

  await controls.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await legacy.getByRole('dialog', { name: 'Clear all data?' })
    .getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(legacy.getByRole('status').getByText('All data cleared · Weekly goal back to 10 h', { exact: true })).toBeVisible();
  expect(await inspectLegacy(legacy)).toEqual({ primary: null, recovery: null });

  await observer.reload();
  await expect(subject(observer, 'Candidate first')).toBeVisible();
  expect(await inspectCandidate(observer)).toEqual(stable);
  expect(await inspectLegacy(observer)).toEqual({ primary: null, recovery: null });

  // Use a different study date because the first candidate session filled the
  // original day's cap. No copy/import/migration or reconnect is performed.
  await add(observer, 'Candidate resumed', '2', PREVIOUS_DAY);
  await expect(subject(observer, 'Candidate first')).toBeVisible();
  await expect(subject(observer, 'Candidate resumed')).toBeVisible();
  const finished = await inspectCandidate(observer);
  expect(receiptRevision(finished)).toBe(2);
  expect(finished.raw).toContain('Candidate resumed');
  expect(finished.raw).not.toContain('Legacy native addition');
  expect(await observer.evaluate(() => window.qaForbiddenDefaultWrites)).toEqual([]);
  expect(await inspectLegacy(observer)).toEqual({ primary: null, recovery: null });
  await testInfo.attach('build-and-profile-boundary', {
    body: JSON.stringify({ ...bundleProof, engine: browser.version(), oldKeysCleared: true, candidateRevisions: [1, 2] }),
    contentType: 'application/json',
  });
});

test('exact legacy App Add repair and Clear cannot change the unified candidate transaction', async ({ page, context, browser }, testInfo) => {
  const candidateEntry = origin + '/tests/qa/unified-profile-authority-fixture.html';
  await page.goto(candidateEntry);
  await expect(page.getByRole('heading', { name: 'Fictional profile authority' })).toBeVisible();
  const seed = await page.evaluate(() => window.qaUnifiedAuthority.initialize());
  if (seed.kind !== 'committed') throw Error('Unified candidate initialization did not commit.');
  const row: Session = {
    ...OLD_SEED,
    id: '26cfac9e-03d6-44d7-a428-b4d61cd13c10',
    subject: 'Fictional candidate session',
  };
  const saved = await page.evaluate(({ expected, row }) => window.qaUnifiedAuthority.mutate({
    expected, token: 'candidate-add', command: { kind: 'add', session: row },
  }), { expected: seed.value.stamp, row });
  if (saved.kind !== 'committed') throw Error('Initial candidate Add did not commit.');
  const pending = await page.evaluate(expected => window.qaUnifiedAuthority.mutate({
    expected, token: 'candidate-pending', command: { kind: 'queue-review', draft: { id: 'fictional-review', activeMs: 65000 } },
  }), saved.value.after);
  if (pending.kind !== 'committed') throw Error('Candidate review did not commit.');
  const readCandidate = (tab: Page) => tab.evaluate(() => window.qaUnifiedAuthority.inspect());
  const stable = await readCandidate(page);
  if (stable.kind !== 'committed') throw Error('Expected candidate snapshot.');
  expect(stable.value.stamp).toMatchObject({ epoch: 0, revision: 2 });
  expect(stable.value.sessions).toEqual([row]);
  expect(stable.value.pending).toEqual([{ id: 'fictional-review', activeMs: 65000 }]);
  // Compare the complete structured-clone record (including stamps/receipts).
  // This does not address the browser's internal DB file representation.
  const stableBytes = JSON.stringify(stable.value);
  expect(await inspectLegacy(page)).toEqual({ primary: null, recovery: null });

  // Only the disposable context receives fictional old unversioned bytes.
  await page.evaluate(raw => localStorage.setItem('tally.data', raw), LEGACY_BACKUP);
  const legacy = await context.newPage();
  await legacy.clock.setFixedTime(new Date(TODAY + 'T12:00:00+05:30'));
  await legacy.goto(origin + LEGACY_PREFIX + '#/dashboard');
  expect(new URL(legacy.url()).origin).toBe(new URL(page.url()).origin);
  const oldData = legacy.getByRole('region', { name: 'Sample data and reset' });
  await expect(oldData).toBeVisible();
  const repaired = await inspectLegacy(legacy);
  expect(repaired.primary).not.toBe(LEGACY_BACKUP);
  expect(repaired.recovery).toBe(LEGACY_BACKUP);
  expect(await readCandidate(page)).toEqual(stable);

  await add(legacy, 'Fictional legacy session', '15');
  const withLegacyAdd = await inspectLegacy(legacy);
  expect(withLegacyAdd.primary).toContain('Fictional legacy session');
  expect(withLegacyAdd.primary).not.toContain('Fictional candidate session');
  expect(withLegacyAdd.recovery).toBe(LEGACY_BACKUP);
  expect(await readCandidate(page)).toEqual(stable);

  await oldData.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await legacy.getByRole('dialog', { name: 'Clear all data?' })
    .getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(legacy.getByRole('status').getByText('All data cleared · Weekly goal back to 10 h', { exact: true })).toBeVisible();
  expect(await inspectLegacy(legacy)).toEqual({ primary: null, recovery: null });
  const candidatePeer = await context.newPage();
  await candidatePeer.goto(candidateEntry);
  const observed = await readCandidate(candidatePeer);
  if (observed.kind !== 'committed') throw Error('Candidate disappeared after legacy clear.');
  expect(JSON.stringify(observed.value)).toBe(stableBytes);

  const cleared = await page.evaluate(expected => window.qaUnifiedAuthority.mutate({
    expected, token: 'candidate-reset', command: { kind: 'reset', confirm: true },
  }), stable.value.stamp);
  if (cleared.kind !== 'committed') throw Error('Candidate reset itself did not commit.');
  expect(cleared.value.after).toMatchObject({ epoch: 1, revision: 0 });
  expect(await candidatePeer.evaluate(expected => window.qaUnifiedAuthority.mutate({
    expected, token: 'candidate-stale-review', command: { kind: 'queue-review', draft: { id: 'stale-fictional-review', activeMs: 65000 } },
  }), observed.value.stamp)).toEqual({ kind: 'blocked', reason: 'stale' });
  const afterClear = await readCandidate(candidatePeer);
  expect(afterClear).toMatchObject({ kind: 'committed', value: { sessions: [], pending: [], receipts: [cleared.value] } });

  const afterResetRow = { ...row, subject: 'New fictional candidate session' };
  const added = await candidatePeer.evaluate(({ expected, afterResetRow }) => window.qaUnifiedAuthority.mutate({
    expected, token: 'candidate-fresh', command: { kind: 'add', session: afterResetRow },
  }), { expected: cleared.value.after, afterResetRow });
  expect(added).toMatchObject({ kind: 'committed', value: { after: { epoch: 1, revision: 1 } } });
  await candidatePeer.reload();
  expect(await readCandidate(candidatePeer)).toMatchObject({ kind: 'committed', value: { sessions: [afterResetRow], pending: [] } });
  expect(await inspectLegacy(legacy)).toEqual({ primary: null, recovery: null });
  await testInfo.attach('exact-legacy-unified-profile-boundary', {
    body: JSON.stringify({ ...bundleProof, engine: browser.version(), legacyAddRepairClear: true,
      candidateStableAcrossLegacy: true, candidateEpochResetAndWrite: true }),
    contentType: 'application/json',
  });
});
