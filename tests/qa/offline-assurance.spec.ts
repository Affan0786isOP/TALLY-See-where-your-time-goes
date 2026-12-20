import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type BrowserContext, type Page, type Request } from '@playwright/test';
import { followTab } from '../e2e/fixtures';

const subject = 'OfflineQaSubjectZeta';
const topic = 'OfflineQaTopicZeta';
const exam = 'OfflineQaExamEta';
const now = new Date('2026-12-19T09:00:00+05:30');
const raw = JSON.stringify({
  schemaVersion: 1,
  sessions: [{ id: '00000000-0000-4000-8000-0000000000ab', subject, topic, studyDate: '2026-12-18', minutes: 31, confidence: 3, createdAt: 1 }],
  exams: [{ id: '00000000-0000-4000-8000-0000000000ba', name: exam, subject: 'Fictional', examDate: '2026-12-20' }],
  goalMinutes: 600,
  theme: 'dark',
});
const recovery = 'fictional recovery bytes; preserve exactly';
const expectedCsv = Buffer.from(
  '\uFEFFDate,Subject,Topic,Minutes,Confidence\r\n'
  + `2026-12-18,"${subject}","${topic}",31,3\r\n`,
);
const marks = [subject, topic, exam];

async function seed(page: Page) {
  // Only at the already verified loopback app, and only once per disposable case.
  await page.evaluate(([study, backup]) => {
    localStorage.setItem('tally.data', study!);
    localStorage.setItem('tally.recovery', backup!);
  }, [raw, recovery]);
}
const bytes = (page: Page) => page.evaluate(() => [
  localStorage.getItem('tally.data'), localStorage.getItem('tally.recovery'),
]);
const dashboard = (page: Page) => page.getByRole('heading', { name: 'Dashboard', exact: true });
const history = (page: Page) => page.getByRole('heading', { name: 'History', exact: true });
const dataPanel = (page: Page) => page.getByRole('region', { name: 'Manage data' });

// Exact one-release filenames, not a wildcard URL bypass; API requests to any
// static URL also fail because resource kind, method, query and body are checked.
async function staticRequests() {
  const result = new Map<string, string>([['/', 'document'], ['/favicon.svg', 'image']]);
  for (const name of await readdir('dist/assets')) {
    const type = name.endsWith('.js') ? 'script' : name.endsWith('.css') ? 'stylesheet' : name.endsWith('.woff2') ? 'font' : null;
    if (type) result.set('/assets/' + name, type);
  }
  result.set('/fonts/dm-sans-latin-wght-normal.woff2', 'font');
  return result;
}
function rejectReason(req: Request, origin: string, assets: Map<string, string>) {
  const url = new URL(req.url());
  if (marks.some(mark => req.url().includes(mark) || req.postData()?.includes(mark) || Object.values(req.headers()).some(value => value.includes(mark)))) return 'synthetic record in request';
  if (url.origin !== origin || url.search || url.username || url.password) return 'unexpected origin or parameters';
  if (req.postData() !== null || !['GET', 'HEAD'].includes(req.method())) return 'non-static HTTP method or body';
  if (assets.get(url.pathname) !== req.resourceType()) return 'not an expected static resource';
  return null;
}

async function limitTraffic(context: BrowserContext, page: Page, baseURL: string) {
  const origin = new URL(baseURL).origin;
  const allowed = await staticRequests();
  const allowedSeen: string[] = [];
  const unexpected: string[] = [];
  const applicationErrors: string[] = [];
  const failedAssets: string[] = [];
  page.on('requestfailed', request => failedAssets.push(new URL(request.url()).pathname));
  page.on('pageerror', error => applicationErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') applicationErrors.push(message.text());
  });
  await context.routeWebSocket('**/*', ws => {
    unexpected.push('unexpected app WebSocket');
    return ws.close();
  });
  // Route interception disables HTTP cache. This audit never uses its result
  // to make warm-cache claims; independent passive diagnostics are below.
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    const reason = rejectReason(request, origin, allowed);
    if (reason !== null) {
      unexpected.push(`${request.method()} ${request.resourceType()}: ${reason}`);
      return route.abort();
    }
    allowedSeen.push(url.pathname);
    return route.continue();
  });
  return { allowedSeen, unexpected, applicationErrors, failedAssets };
}

test('already-open production app reads routes and exports exact CSV offline with no study egress', async ({ browser, page, context, baseURL }, info) => {
  const traffic = await limitTraffic(context, page, baseURL!);
  await page.clock.setFixedTime(now);
  await page.goto('/#/dashboard');
  await expect(dashboard(page)).toBeVisible();
  await seed(page);
  await page.reload();
  await expect(dataPanel(page).getByRole('button', { name: 'Export all 1 session as CSV' })).toBeEnabled();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(await bytes(page)).toEqual([raw, recovery]);
  expect(traffic.allowedSeen).toContain('/');
  expect(traffic.allowedSeen.some(path => path.endsWith('.js'))).toBe(true);
  expect(traffic.allowedSeen.some(path => path.endsWith('.css'))).toBe(true);
  const connectedRequests = [...traffic.allowedSeen];
  expect(connectedRequests).not.toHaveLength(0);
  const hashBefore = await page.evaluate(() => performance.timeOrigin);

  await context.setOffline(true);
  await followTab(page, 'History');
  await expect(history(page)).toBeVisible();
  await expect(page.getByRole('main')).toContainText(subject);
  await expect(page.getByRole('main')).toContainText(topic);
  await followTab(page, 'Study tools');
  await expect(page.getByRole('heading', { name: 'Study tools', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).toContainText(exam);
  await followTab(page, 'Dashboard');
  await expect(dashboard(page)).toBeVisible();
  const downloading = page.waitForEvent('download');
  await dataPanel(page).getByRole('button', { name: 'Export all 1 session as CSV' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('tally-sessions-all-2026-12-19-090000.csv');
  expect(await download.failure()).toBeNull();
  expect(await readFile(await download.path())).toEqual(expectedCsv);
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(hashBefore);
  expect(await bytes(page)).toEqual([raw, recovery]);

  expect(traffic.allowedSeen).toEqual(connectedRequests);
  expect(traffic.unexpected).toEqual([]);
  expect(traffic.failedAssets).toEqual([]);
  expect(traffic.applicationErrors).toEqual([]);
  await info.attach('offline-traffic.json', { contentType: 'application/json', body: JSON.stringify({
    engine: browser.version(), project: info.project.name, connectedStaticRequests: [...new Set(connectedRequests)].sort(),
    afterCutHttpRequests: 0, unexpectedHttpOrWebSocketAttempts: traffic.unexpected.length,
  }, null, 2) });
});

type AppOutcome = 'rendered' | 'not-rendered';
async function probe(page: Page, reload = false): Promise<AppOutcome> {
  // Offline is deliberately diagnostic: engine HTTP cache/error outcomes are
  // reported, not asserted as part of the app's already-open offline contract.
  try {
    if (reload) await page.reload({ waitUntil: 'load', timeout: 5_000 });
    else await page.goto('/#/history', { waitUntil: 'load', timeout: 5_000 });
  } catch {
    // Some engines reject navigation while others load an error document.
    return 'not-rendered';
  }
  try {
    await history(page).waitFor({ timeout: 2_000 });
    return 'rendered';
  } catch {
    return 'not-rendered';
  }
}

test('diagnostic: cold offline navigation versus first connected launch', async ({ page, context, browser }, info) => {
  // Not intercepted: do not change HTTP cache settings for this diagnostic.
  await context.setOffline(true);
  const cold = await probe(page);
  await context.setOffline(false);
  await page.goto('/#/history');
  await expect(history(page)).toBeVisible();
  expect((await bytes(page))[0]).toBeNull();
  info.annotations.push({ type: 'offline-diagnostic', description: `cold: ${cold}` });
  console.log(`OFFLINE-DIAGNOSTIC ${info.project.name} ${browser.version()} cold=${cold}`);
});

test('diagnostic: warm offline reload and full browser reopen, then exact recovery online', async ({ browser, baseURL, timezoneId, viewport, isMobile, hasTouch, launchOptions }, info) => {
  const profile = await mkdtemp(join(tmpdir(), 'tally-offline-assurance-'));
  const open = () => browser.browserType().launchPersistentContext(profile, {
    ...launchOptions, timezoneId, viewport, isMobile, hasTouch, baseURL,
  });
  // No request routes: these outcomes can reflect ordinary HTTP cache.
  let context: BrowserContext | undefined;
  try {
    context = await open();
    const page = context.pages()[0] ?? await context.newPage();
    await page.goto('/#/history');
    await expect(history(page)).toBeVisible();
    await seed(page);
    await page.reload();
    await expect(page.getByRole('main')).toContainText(subject);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await context.setOffline(true);
    const reload = await probe(page, true);
    if (reload === 'rendered') expect(await bytes(page)).toEqual([raw, recovery]);
    await context.close();
    context = await open();
    const reopened = context.pages()[0] ?? await context.newPage();
    await context.setOffline(true);
    const reopen = await probe(reopened);
    if (reopen === 'rendered') expect(await bytes(reopened)).toEqual([raw, recovery]);
    await context.setOffline(false);
    await reopened.goto('/#/history');
    await expect(reopened.getByRole('main')).toContainText(subject);
    expect(await bytes(reopened)).toEqual([raw, recovery]);
    info.annotations.push({ type: 'offline-diagnostic', description: `warm reload: ${reload}; reopen: ${reopen}` });
    console.log(`OFFLINE-DIAGNOSTIC ${info.project.name} ${browser.version()} reload=${reload} reopen=${reopen}`);
  } finally {
    try {
      await context?.close();
    } finally {
      await rm(profile, { recursive: true, force: true, maxRetries: 3 });
    }
  }
});
