import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import ts from 'typescript';

type Candidate = typeof import('./study-receipt-legacy-fixture');
type Initial = Awaited<ReturnType<Candidate['seed']>>;
const modulePath = '/qa-candidate/fixture.js';
const baselineSha = '24e5a4f3eef8b551018aec0ab643b629047e5dfb';
const date = '2026-12-19';
const then = new Date(date + 'T12:00:00+05:30');
const original = {
  schemaVersion: 1,
  sessions: [{
    id: '8ea3422d-5b58-4178-9a1c-b4e33fd11fd2', createdAt: 1,
    studyDate: date, subject: 'Fictional original', minutes: 30, confidence: 4,
  }],
  goalMinutes: 600, theme: 'system', exams: [], timer: null, minWriter: '1.4',
};
let server: Server;
let origin: string;
let indexHash: string;

async function transpile(url: URL) {
  return ts.transpileModule(await readFile(url, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
  }).outputText;
}

test.beforeAll(async () => {
  const dist = process.env.TALLY_LEGACY_DIST?.trim();
  if (!dist) throw new Error('Set TALLY_LEGACY_DIST to a build of exact private v1.2.1 baseline ' + baselineSha);
  type File = { type: string; body: Buffer | string };
  const files = new Map<string, File>();
  const index = await readFile(resolve(dist, 'index.html'));
  indexHash = createHash('sha256').update(index).digest('hex');
  files.set('/legacy/', { type: 'text/html; charset=utf-8', body: index });
  files.set('/qa-candidate/', {
    type: 'text/html; charset=utf-8',
    body: '<!doctype html><title>Isolated receipt QA</title><p>Fictional records only.</p>',
  });
  files.set(modulePath, {
    type: 'text/javascript; charset=utf-8',
    body: await transpile(new URL('./study-receipt-legacy-fixture.ts', import.meta.url)),
  });
  files.set('/qa-candidate/protocol.js', {
    type: 'text/javascript; charset=utf-8',
    body: await transpile(new URL('../../src/storage/studyWriteReceipt.ts', import.meta.url)),
  });
  const typeFor = (name: string) => name.endsWith('.js') ? 'text/javascript' :
    name.endsWith('.css') ? 'text/css' : name.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream';
  for (const dir of ['assets', 'fonts']) {
    for (const file of await readdir(resolve(dist, dir), { withFileTypes: true })) {
      if (file.isFile()) files.set('/' + dir + '/' + file.name, {
        type: typeFor(file.name), body: await readFile(resolve(dist, dir, file.name)),
      });
    }
  }
  files.set('/favicon.svg', { type: 'image/svg+xml', body: await readFile(resolve(dist, 'favicon.svg')) });
  server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
    const file = files.get(path);
    response.writeHead(file ? 200 : 404, { 'content-type': file?.type ?? 'text/plain', 'cache-control': 'no-store' });
    response.end(file?.body ?? 'Unknown QA route');
  });
  await new Promise<void>((ok, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', ok);
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No HTTP fixture port.');
  origin = 'http://127.0.0.1:' + address.port;
});

test.afterAll(async () => {
  if (server) await new Promise<void>((ok, fail) => server.close(error => error ? fail(error) : ok()));
});

function inspect(page: Page, expected: Initial) {
  return page.evaluate(async ({ modulePath, expected }) =>
    (await import(modulePath) as Candidate).inspect(expected), { modulePath, expected });
}

for (const action of ['add', 'reset'] as const) {
  test(`real v1.2.1 can ${action} after a newer-writer stamp; a fresh receipt observer detects the mismatch`,
    async ({ page, context, browser }, testInfo) => {
      await page.goto(origin + '/qa-candidate/');
      const input = JSON.stringify(original);
      const stamp = await page.evaluate(async ({ modulePath, input }) =>
        (await import(modulePath) as Candidate).seed(input), { modulePath, input });
      expect(await inspect(page, stamp)).toMatchObject({
        raw: input, receipt: stamp, proposal: { kind: 'reserve' }, backup: null,
      });

      const legacy = await context.newPage();
      await legacy.clock.setFixedTime(then);
      await legacy.goto(origin + '/legacy/#/dashboard');
      expect(new URL(legacy.url()).origin).toBe(new URL(page.url()).origin);
      // Distinguish the old study UI from the sprint that renames this section.
      const controls = legacy.getByRole('region', { name: 'Sample data and reset' });
      await expect(controls).toBeVisible();
      if (action === 'add') {
        await legacy.getByRole('button', { name: 'Add session', exact: true }).first().click();
        const form = legacy.getByRole('dialog', { name: 'Add session' });
        await form.getByLabel('Subject').fill('Fictional v1.2 write');
        await form.getByLabel('Minutes studied').fill('15');
        await form.getByRole('radio', { name: '3', exact: true }).check({ force: true });
        await form.getByRole('button', { name: 'Save session' }).click();
        await expect(legacy.getByRole('status').filter({ hasText: /Session saved · Fictional v1.2 write/ })).toBeVisible();
      } else {
        await controls.getByRole('button', { name: 'Clear all data', exact: true }).click();
        await legacy.getByRole('dialog', { name: 'Clear all data?' })
          .getByRole('button', { name: 'Clear all data', exact: true }).click();
        await expect(legacy.getByRole('status').filter({ hasText: /All data cleared/ })).toBeVisible();
      }

      const observer = await context.newPage();
      await observer.goto(origin + '/qa-candidate/');
      const observed = await inspect(observer, stamp);
      const reason = action === 'add' ? 'fingerprint-mismatch' : 'storage-unavailable';
      expect(observed).toMatchObject({ receipt: stamp, proposal: { kind: 'blocked', reason }, backup: null });
      if (action === 'add') {
        expect(observed.raw).not.toBe(input);
        const after: typeof original = JSON.parse(observed.raw!);
        expect(after.minWriter).toBe('1.4');
        expect(after.sessions).toEqual([
          original.sessions[0],
          expect.objectContaining({ subject: 'Fictional v1.2 write', minutes: 15, confidence: 3, studyDate: date }),
        ]);
      } else {
        expect(observed.raw).toBeNull();
      }
      await testInfo.attach('baseline-and-boundary', {
        body: JSON.stringify({ baselineSha, indexHash, browser: browser.version(), action, reason }),
        contentType: 'application/json',
      });
    });
}
