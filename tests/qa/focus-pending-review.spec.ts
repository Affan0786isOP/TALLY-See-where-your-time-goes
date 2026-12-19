import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect, test, type BrowserContext } from '@playwright/test';
import ts from 'typescript';

type Fixture = typeof import('./focus-pending-review-fixture');

const BEGIN = Date.UTC(2026, 11, 19, 18, 20); // 23:50 in Kolkata
const MINUTE = 60_000;
const RUN = 'fictional-pending-review';
const DEADLINE = BEGIN + 25 * MINUTE;
const PREFIX = '/__tally_fixture__/focus-pending/';
const STUDY = '{"fictionalHistory":[{"subject":"QA History","minutes":35}]}';
const BACKUP = '{"fictionalBackup":true}';
const modules = {
  '/__tally_fixture__/focus-pending/focus-pending-review-fixture': './focus-pending-review-fixture.ts',
  '/src/domain/calendar': '../../src/domain/calendar.ts',
  '/src/domain/entry': '../../src/domain/entry.ts',
  '/src/domain/session': '../../src/domain/session.ts',
  '/src/domain/focusRunValidation': '../../src/domain/focusRunValidation.ts',
  '/src/domain/focusTimer': '../../src/domain/focusTimer.ts',
} as const;

for (const abort of [false, true]) {
  test(abort ? 'aborted deadline leaves the active timer intact until explicit retry' :
    'a pending countdown review survives a full Chromium restart without duplicate writes', async ({ browserName }) => {
    expect(browserName).toBe('chromium');
    const profile = await mkdtemp(join(tmpdir(), 'tally-qa-focus-pending-'));
    const compiled = new Map(await Promise.all(Object.entries(modules).map(async ([path, file]) =>
      [path, ts.transpileModule(await readFile(new URL(file, import.meta.url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
      }).outputText] as const)));
    const server = createServer((request, response) => {
      const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
      const source = compiled.get(path);
      if (source !== undefined) response.writeHead(200, { 'content-type': 'application/javascript' }).end(source);
      else if (path === PREFIX) response.writeHead(200, { 'content-type': 'text/html' })
        .end('<!doctype html><link rel="icon" href="data:,"><title>Fictional Focus pending review</title><output id="status"></output>');
      else response.writeHead(404).end();
    });
    let context: BrowserContext | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Missing local fixture port.');
      const url = `http://127.0.0.1:${address.port}${PREFIX}`;
      const executablePath = process.env.PW_CHROME_PATH?.trim();
      async function launch() {
        context = await chromium.launchPersistentContext(profile, {
          ...(executablePath ? { executablePath } : {}), timezoneId: 'Asia/Kolkata',
        });
        const page = context.pages()[0] ?? await context.newPage();
        await page.goto(url);
        return page;
      }

      const first = await launch();
      const before = await first.evaluate(async ({ begin, run, study, backup, moduleUrl }) => {
        localStorage.setItem('tally.data', study);
        localStorage.setItem('tally.recovery', backup);
        const fixture = await import(moduleUrl) as Fixture;
        return fixture.start(run, begin);
      }, { begin: BEGIN, run: RUN, study: STUDY, backup: BACKUP, moduleUrl: PREFIX + 'focus-pending-review-fixture' });
      expect(before).toMatchObject({ committed: true, state: { version: 1, active: { id: RUN, revision: 0 }, pending: null } });
      const moduleUrl = PREFIX + 'focus-pending-review-fixture';
      const attempt = () => first.evaluate(async ({ run, deadline, abort, moduleUrl }) => {
        const fixture = await import(moduleUrl) as Fixture;
        return { acknowledged: await fixture.reconcile(run, 0, deadline + 8 * 60_000, abort), counts: fixture.counters() };
      }, { run: RUN, deadline: DEADLINE, abort, moduleUrl });
      const firstAttempt = await attempt();
      if (abort) {
        expect(firstAttempt).toEqual({ acknowledged: false, counts: { putRequests: 2, completedPuts: 1 } });
        await expect(first.locator('#status')).toHaveText('');
        const afterAbort = await first.evaluate(async moduleUrl => {
          const fixture = await import(moduleUrl) as Fixture;
          return fixture.restore();
        }, moduleUrl);
        expect(afterAbort).toEqual(before);
        await expect(first.locator('#status')).toHaveText('');
        const retried = await first.evaluate(async ({ run, deadline, moduleUrl }) => {
          const fixture = await import(moduleUrl) as Fixture;
          return { acknowledged: await fixture.reconcile(run, 0, deadline + 8 * 60_000), counts: fixture.counters() };
        }, { run: RUN, deadline: DEADLINE, moduleUrl });
        expect(retried).toEqual({ acknowledged: true, counts: { putRequests: 3, completedPuts: 2 } });
      } else {
        expect(firstAttempt).toEqual({ acknowledged: true, counts: { putRequests: 2, completedPuts: 2 } });
      }
      await expect(first.locator('#status')).toHaveText('Session finished · Review');
      await first.context().close();
      context = undefined;
      expect(first.isClosed()).toBe(true);
      const reopened = await launch();
      expect(reopened.url()).toBe(url);
      const after = await reopened.evaluate(async ({ run, deadline, moduleUrl }) => {
        const fixture = await import(moduleUrl) as Fixture;
        const firstRead = await fixture.restore();
        const replay = await fixture.reconcile(run, 0, deadline + 20 * 60_000);
        return {
          firstRead, replay, secondRead: await fixture.restore(), counts: fixture.counters(),
          study: localStorage.getItem('tally.data'), backup: localStorage.getItem('tally.recovery'),
          databases: (await indexedDB.databases()).map(db => db.name),
        };
      }, { run: RUN, deadline: DEADLINE, moduleUrl });
      expect(after.firstRead).toEqual({ committed: true, state: {
        version: 1, active: null, pending: { runId: RUN, checkElapsed: true, rounds: [{
          round: 1, activeMs: 25 * MINUTE, endedAt: DEADLINE, studyDate: '2026-12-20',
          subject: 'Fictional focus', topic: 'Local pending-review QA', provenance: 'recovered', unfinished: false,
        }] },
      } });
      expect(after.secondRead).toEqual(after.firstRead);
      expect(after.replay).toBe(true);
      expect(after.counts).toEqual({ putRequests: 0, completedPuts: 0 });
      expect(after.study).toBe(STUDY);
      expect(after.backup).toBe(BACKUP);
      expect(after.databases).toEqual(['qa-focus-pending-review']);
      await expect(reopened.locator('#status')).toHaveText('Session finished · Review');
    } finally {
      try {
        await context?.close();
      } finally {
        await new Promise<void>(resolve => server.close(() => resolve()));
        await rm(profile, { recursive: true, force: true });
      }
    }
  });
}
