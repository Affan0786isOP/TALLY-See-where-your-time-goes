import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect, test, type BrowserContext } from '@playwright/test';
import ts from 'typescript';

type TimerModule = typeof import('../../src/domain/focusTimer');
type ValidatorModule = typeof import('../../src/domain/focusRunValidation');
type StoreModule = typeof import('../../src/storage/focusDatabase');

declare global {
  interface Window {
    qaFocusRestartStudyWrites: string[];
  }
}

const BEGIN = Date.UTC(2026, 11, 19, 10);
const MINUTE = 60_000;
const RUN_ID = 'fixture-clean-restart';
const PREFIX = '/__tally_fixture__/focus-restart/';
const STUDY = JSON.stringify({
  schemaVersion: 1,
  sessions: [{
    id: '94780f0e-216e-4aa8-9da6-7b87347327b5',
    createdAt: BEGIN - 86_400_000,
    studyDate: '2026-12-18', subject: 'Fictional history', minutes: 35, confidence: 4,
  }],
  goalMinutes: 450, theme: 'dark', exams: [], timer: null,
});
const RECOVERY = JSON.stringify({ ...JSON.parse(STUDY), goalMinutes: 600 });
const sources = {
  calendar: '../../src/domain/calendar.ts',
  entry: '../../src/domain/entry.ts',
  focusTimer: '../../src/domain/focusTimer.ts',
  focusRunValidation: '../../src/domain/focusRunValidation.ts',
  session: '../../src/domain/session.ts',
  focusDatabase: '../../src/storage/focusDatabase.ts',
} as const;

test('a running fictional countdown survives a full Chromium restart and pauses after recovery', async ({ browserName }, testInfo) => {
  expect(browserName).toBe('chromium');
  const bytes = await Promise.all(Object.entries(sources).map(async ([name, file]) => {
    const source = await readFile(new URL(file, import.meta.url), 'utf8');
    const compiled = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
    }).outputText;
    return { name, file, compiled, sourceSha256: createHash('sha256').update(source).digest('hex') };
  }));
  const modules = new Map(bytes.map(({ name, compiled }) => [PREFIX + name, compiled]));
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
    const module = modules.get(path);
    if (module !== undefined) {
      response.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' });
      response.end(module);
    } else if (path === PREFIX) {
      // No app startup, routing, or real History is mounted.
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      response.end('<!doctype html><link rel="icon" href="data:,"><title>Fictional Focus restart QA</title>');
    } else {
      response.writeHead(404).end();
    }
  });
  const profile = await mkdtemp(join(tmpdir(), 'tally-focus-clean-restart-'));
  let context: BrowserContext | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No loopback fixture port.');
    const url = `http://127.0.0.1:${address.port}${PREFIX}`;
    const executablePath = process.env.PW_CHROME_PATH?.trim();
    const launch = async () => {
      const browser = await chromium.launchPersistentContext(profile, {
        ...(executablePath ? { executablePath } : {}),
        viewport: { width: 1280, height: 720 },
        timezoneId: 'Asia/Kolkata',
      });
      context = browser;
      await browser.addInitScript(() => {
        const tracked = ['tally.data', 'tally.recovery'];
        window.qaFocusRestartStudyWrites = [];
        const set = Storage.prototype.setItem;
        const remove = Storage.prototype.removeItem;
        const clear = Storage.prototype.clear;
        Storage.prototype.setItem = function (key, value) {
          if (this === localStorage && tracked.includes(key)) window.qaFocusRestartStudyWrites.push('set:' + key);
          return set.call(this, key, value);
        };
        Storage.prototype.removeItem = function (key) {
          if (this === localStorage && tracked.includes(key)) window.qaFocusRestartStudyWrites.push('remove:' + key);
          return remove.call(this, key);
        };
        Storage.prototype.clear = function () {
          if (this === localStorage) window.qaFocusRestartStudyWrites.push('clear');
          return clear.call(this);
        };
      });
      const page = browser.pages()[0] ?? await browser.newPage();
      await page.goto(url);
      return { browser, page };
    };

    const first = await launch();
    const before = await first.page.evaluate(async ({ prefix, begin, minute, id, study, recovery }) => {
      localStorage.setItem('tally.data', study);
      localStorage.setItem('tally.recovery', recovery);
      const { createFocusDatabase } = await import(prefix + 'focusDatabase') as StoreModule;
      const { isFocusRun } = await import(prefix + 'focusRunValidation') as ValidatorModule;
      const { anchorFocusClock, readFocusTimer, startFocusTimer } = await import(prefix + 'focusTimer') as TimerModule;
      const store = createFocusDatabase(indexedDB, isFocusRun);
      const started = await store.transact(current => {
        if (current !== null) throw new Error('Fictional profile did not start empty.');
        const run = startFocusTimer(id, { mode: 'countdown', minutes: 25 }, begin,
          { subject: 'Fictional focus', topic: 'Normal restart' });
        return { kind: 'put', next: run, result: run };
      });
      if (started.status !== 'committed') throw new Error('Fictional countdown could not start.');
      const projected = readFocusTimer(started.value, {
        kind: 'visible', epochMs: begin + 5 * minute, monotonicMs: 5 * minute,
        anchor: anchorFocusClock(started.value, begin, 0),
      });
      return {
        run: started.value, projected, stored: await store.read(),
        study: localStorage.getItem('tally.data'), recovery: localStorage.getItem('tally.recovery'),
        studyWrites: window.qaFocusRestartStudyWrites,
      };
    }, { prefix: PREFIX, begin: BEGIN, minute: MINUTE, id: RUN_ID, study: STUDY, recovery: RECOVERY });
    expect(before.run).toMatchObject({ id: RUN_ID, revision: 0, completed: [] });
    expect(before.projected).toEqual({ state: 'running', activeMs: 5 * MINUTE, remainingMs: 20 * MINUTE, checkElapsed: false });
    expect(before.stored).toEqual({ status: 'committed', value: before.run });
    expect(before.study).toBe(STUDY);
    expect(before.recovery).toBe(RECOVERY);
    expect(before.studyWrites).toEqual(['set:tally.data', 'set:tally.recovery']);

    // Closing a persistent context closes its browser. The second launch
    // acquires the same on-disk profile through a newly started browser.
    await first.browser.close();
    context = undefined;
    expect(first.page.isClosed()).toBe(true);
    const second = await launch();
    expect(second.browser).not.toBe(first.browser);
    expect(second.page.url()).toBe(url);
    const after = await second.page.evaluate(async ({ prefix, reopenAt, id }) => {
      const { createFocusDatabase } = await import(prefix + 'focusDatabase') as StoreModule;
      const { isFocusRun } = await import(prefix + 'focusRunValidation') as ValidatorModule;
      const { anchorFocusClock, readFocusTimer, transitionFocusTimer } = await import(prefix + 'focusTimer') as TimerModule;
      const store = createFocusDatabase(indexedDB, isFocusRun);
      const reopened = await store.read();
      if (reopened.status !== 'committed' || !reopened.value) throw new Error('Fictional run did not survive restart.');
      const recovery = readFocusTimer(reopened.value, { kind: 'recovery', epochMs: reopenAt });
      const beforePause = await store.read();
      // Normal explicit Pause at +10 s using a foreground anchor in this
      // process, keeping the elapsed projection and its recovery warning.
      const anchor = anchorFocusClock(reopened.value, reopenAt, 0, recovery.activeMs);
      const paused = await store.transact(current => {
        if (!current) throw new Error('No current run to pause.');
        const next = transitionFocusTimer(current, { id, revision: 0 }, { type: 'pause' }, {
          kind: 'visible', epochMs: reopenAt + 10_000, monotonicMs: 10_000, anchor, checkElapsed: recovery.checkElapsed,
        });
        if (next.kind !== 'updated') throw new Error('Pause did not update the current run.');
        return { kind: 'put', next: next.run, result: next.run };
      });
      const stored = await store.read();
      if (stored.status !== 'committed' || !stored.value) throw new Error('No paused run persisted.');
      return {
        reopened, recovery, beforePause, paused, stored,
        pausedView: readFocusTimer(stored.value, { kind: 'recovery', epochMs: reopenAt + 60_000 }),
        study: localStorage.getItem('tally.data'), backup: localStorage.getItem('tally.recovery'),
        studyWrites: window.qaFocusRestartStudyWrites, browser: navigator.userAgent,
      };
    }, { prefix: PREFIX, reopenAt: BEGIN + 7 * MINUTE, id: RUN_ID });

    expect(after.reopened).toEqual(before.stored);
    expect(after.beforePause).toEqual(before.stored);
    expect(after.recovery).toEqual({ state: 'running', activeMs: 7 * MINUTE, remainingMs: 18 * MINUTE, checkElapsed: true });
    const expectedPause = {
      ...before.run,
      revision: 1,
      phase: { ...before.run.phase, accumulatedMs: 7 * MINUTE + 10_000, resumedAt: null },
      checkElapsed: true,
    };
    expect(after.paused).toEqual({ status: 'committed', value: expectedPause });
    expect(after.stored).toEqual(after.paused);
    expect(after.pausedView).toEqual({ state: 'paused', activeMs: 7 * MINUTE + 10_000, remainingMs: 18 * MINUTE - 10_000, checkElapsed: true });
    expect(after.study).toBe(STUDY);
    expect(after.backup).toBe(RECOVERY);
    expect(after.studyWrites).toEqual([]);

    await testInfo.attach('focus-restart-evidence', {
      body: JSON.stringify({
        node: process.version, browser: after.browser, profile: 'new disposable persistent profile',
        origin: 'same isolated loopback origin across both launches',
        initial: before.projected, recovered: after.recovery, paused: after.pausedView,
        studyWriteAttemptsAfterRestart: after.studyWrites,
        modules: bytes.map(({ file, sourceSha256 }) => ({ file, sourceSha256 })),
      }, null, 2),
      contentType: 'application/json',
    });
  } finally {
    try {
      await context?.close();
    } finally {
      try {
        if (server.listening) {
          await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
        }
      } finally {
        await rm(profile, { recursive: true, force: true, maxRetries: 3 });
      }
    }
  }
});
