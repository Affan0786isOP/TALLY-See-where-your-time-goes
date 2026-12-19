import { readFile } from 'node:fs/promises';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import ts from 'typescript';
import type { FocusRun } from '../../src/domain/focusTimer';

const PREFIX = '/__tally_fixture__/focus-run/';
const BEGIN = Date.UTC(2026, 11, 19, 10);
const STUDY = '{ "schemaVersion":1, "sessions":[], "goalMinutes":600, "theme":"system" }';
const sources = {
  calendar: '../../src/domain/calendar.ts',
  entry: '../../src/domain/entry.ts',
  focusTimer: '../../src/domain/focusTimer.ts',
  focusRunValidation: '../../src/domain/focusRunValidation.ts',
  session: '../../src/domain/session.ts',
  focusDatabase: '../../src/storage/focusDatabase.ts',
} as const;
type TimerModule = typeof import('../../src/domain/focusTimer');
type ValidatorModule = typeof import('../../src/domain/focusRunValidation');
type StoreModule = typeof import('../../src/storage/focusDatabase');

async function installTestModules(context: BrowserContext) {
  const files = new Map(await Promise.all(Object.entries(sources).map(async ([name, file]) => {
    const source = await readFile(new URL(file, import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
    });
    return [PREFIX + name, outputText] as const;
  })));
  // Serve the real, unbundled test-only modules in an isolated browser context.
  // Their relative imports resolve here without touching the production entry.
  await context.route('**' + PREFIX + '*', async route => {
    const body = files.get(new URL(route.request().url()).pathname);
    if (body === undefined) await route.abort();
    else await route.fulfill({ status: 200, contentType: 'application/javascript', body });
  });
}

test.beforeEach(async ({ context, page }) => {
  await installTestModules(context);
  await page.goto('/#/home');
  await page.evaluate(study => localStorage.setItem('tally.data', study), STUDY);
});

test('two tabs start from empty, but only one transaction creates a Focus run', async ({ context, page }) => {
  const peer = await context.newPage();
  await peer.goto('/#/home');
  const arrivals = new Set<Page>();
  let release!: () => void;
  const barrier = new Promise<void>(resolve => { release = resolve; });
  await context.exposeBinding('readyToStartFocus', async ({ page: participant }) => {
    arrivals.add(participant);
    if (arrivals.has(page) && arrivals.has(peer)) release();
    await barrier;
  });

  const results = await Promise.all([page, peer].map((tab, index) => tab.evaluate(async ({ prefix, id, begin }) => {
    const { createFocusDatabase } = await import(prefix + 'focusDatabase') as StoreModule;
    const { isFocusRun } = await import(prefix + 'focusRunValidation') as ValidatorModule;
    const { startFocusTimer } = await import(prefix + 'focusTimer') as TimerModule;
    const store = createFocusDatabase(indexedDB, isFocusRun);
    const before = await store.read();
    await (window as typeof window & { readyToStartFocus: () => Promise<void> }).readyToStartFocus();
    const start = await store.transact<{ outcome: 'started' | 'occupied'; run: FocusRun }>((current) => {
      if (current !== null) return { kind: 'unchanged', result: { outcome: 'occupied', run: current } };
      const run = startFocusTimer(id, { mode: 'countdown', minutes: 2 }, begin);
      return { kind: 'put', next: run, result: { outcome: 'started', run } };
    });
    return { before, start };
  }, { prefix: PREFIX, id: 'fixture-contender-' + index, begin: BEGIN })));

  expect(arrivals.size).toBe(2);
  for (const tab of results) expect(tab.before).toEqual({ status: 'committed', value: null });
  const outcomes = results.flatMap(tab => tab.start.status === 'committed' ? [tab.start.value] : []);
  expect(outcomes.map(result => result.outcome).sort()).toEqual(['occupied', 'started']);
  const winner = outcomes.find(result => result.outcome === 'started')?.run;
  expect(winner?.id).toMatch(/^fixture-contender-[01]$/);
  expect(outcomes.find(result => result.outcome === 'occupied')?.run).toEqual(winner);
  await Promise.all([page.reload(), peer.reload()]);
  for (const tab of [page, peer]) {
    expect(await tab.evaluate(async (prefix) => {
      const { createFocusDatabase } = await import(prefix + 'focusDatabase') as StoreModule;
      const { isFocusRun } = await import(prefix + 'focusRunValidation') as ValidatorModule;
      return { run: await createFocusDatabase(indexedDB, isFocusRun).read(), study: localStorage.getItem('tally.data') };
    }, PREFIX)).toEqual({ run: { status: 'committed', value: winner }, study: STUDY });
  }
});

test('paused run survives reload, ignores a stale transition, and resumes without paused time', async ({ page }) => {
  const paused = await page.evaluate(async ({ prefix, begin }) => {
    const { createFocusDatabase } = await import(prefix + 'focusDatabase') as StoreModule;
    const { isFocusRun } = await import(prefix + 'focusRunValidation') as ValidatorModule;
    const { anchorFocusClock, startFocusTimer, transitionFocusTimer } = await import(prefix + 'focusTimer') as TimerModule;
    const store = createFocusDatabase(indexedDB, isFocusRun);
    const started = await store.transact(current => {
      if (current) throw new Error('Unexpected fixture state');
      const run = startFocusTimer('fixture-run', { mode: 'countdown', minutes: 2 }, begin,
        { subject: 'Science', topic: 'Heat' });
      return { kind: 'put', next: run, result: run.id };
    });
    if (started.status !== 'committed') throw new Error('Fixture did not start');
    return store.transact(current => {
      if (!current) throw new Error('No run to pause');
      const pause = transitionFocusTimer(current, { id: 'fixture-run', revision: 0 }, { type: 'pause' }, {
        kind: 'visible', epochMs: begin + 30_000, monotonicMs: 30_000, anchor: anchorFocusClock(current, begin, 0),
      });
      if (pause.kind !== 'updated') throw new Error('Pause did not update the fixture run');
      return { kind: 'put', next: pause.run, result: pause.run };
    });
  }, { prefix: PREFIX, begin: BEGIN });
  const expectedPause = {
    id: 'fixture-run', revision: 1, config: { mode: 'countdown', minutes: 2 },
    phase: { kind: 'focus', round: 1, durationMs: 120_000, startedAt: BEGIN, accumulatedMs: 30_000, resumedAt: null },
    topic: { subject: 'Science', topic: 'Heat' }, completed: [], nextRoundTiming: null, checkElapsed: false,
  };
  expect(paused).toEqual({ status: 'committed', value: expectedPause });
  await page.reload();

  const resumedAt = BEGIN + 11 * 60_000;
  const observed = await page.evaluate(async ({ prefix, resumedAt }) => {
    const { createFocusDatabase } = await import(prefix + 'focusDatabase') as StoreModule;
    const { isFocusRun } = await import(prefix + 'focusRunValidation') as ValidatorModule;
    const { anchorFocusClock, readFocusTimer, transitionFocusTimer } = await import(prefix + 'focusTimer') as TimerModule;
    const store = createFocusDatabase(indexedDB, isFocusRun);
    const loaded = await store.read();
    const stale = await store.transact(current => {
      if (!current) throw new Error('Did not recover the paused run');
      const ignored = transitionFocusTimer(current, { id: 'fixture-run', revision: 0 }, { type: 'resume' },
        { kind: 'recovery', epochMs: resumedAt });
      if (ignored.kind !== 'unchanged') throw new Error('Stale revision reached the write path');
      return { kind: 'unchanged', result: ignored.reason };
    });
    const resume = await store.transact(current => {
      if (!current) throw new Error('No run to resume');
      const next = transitionFocusTimer(current, { id: 'fixture-run', revision: 1 }, { type: 'resume' },
        { kind: 'recovery', epochMs: resumedAt });
      if (next.kind !== 'updated') throw new Error('Resume did not update the fixture run');
      return { kind: 'put', next: next.run, result: true };
    });
    const saved = await store.read();
    if (saved.status !== 'committed' || !saved.value) throw new Error('No resumed run persisted');
    const projected = readFocusTimer(saved.value, {
      kind: 'visible', epochMs: resumedAt + 15_000, monotonicMs: 15_000,
      anchor: anchorFocusClock(saved.value, resumedAt, 0),
    });
    return { loaded, stale, resume, saved, projected, study: localStorage.getItem('tally.data') };
  }, { prefix: PREFIX, resumedAt });
  expect(observed).toEqual({
    loaded: { status: 'committed', value: expectedPause },
    stale: { status: 'committed', value: 'stale' },
    resume: { status: 'committed', value: true },
    saved: {
      status: 'committed',
      value: { ...expectedPause, revision: 2, phase: { ...expectedPause.phase, resumedAt } },
    },
    projected: { activeMs: 45_000, remainingMs: 75_000, state: 'running', checkElapsed: false },
    study: STUDY,
  });
});

test('an invalid runtime value is neither read as empty nor repaired by a start intent', async ({ page }) => {
  const corrupt = {
    id: 'malformed-fixture', revision: 5, config: { mode: 'countdown', minutes: 2 },
    phase: { kind: 'focus', round: 1, durationMs: 0, startedAt: BEGIN, accumulatedMs: 0, resumedAt: BEGIN },
    topic: { subject: 'Science', topic: 'Heat' }, completed: [], nextRoundTiming: null, checkElapsed: false,
  };
  const observed = await page.evaluate(async ({ prefix, corrupt, begin }) => {
    const { createFocusDatabase } = await import(prefix + 'focusDatabase') as StoreModule;
    const { isFocusRun } = await import(prefix + 'focusRunValidation') as ValidatorModule;
    const { startFocusTimer } = await import(prefix + 'focusTimer') as TimerModule;
    const open = () => new Promise<IDBDatabase>((resolve, reject) => {
      const selected = indexedDB.open('tally.focus', 1);
      selected.onupgradeneeded = () => { selected.result.createObjectStore('focus'); };
      selected.onsuccess = () => resolve(selected.result);
      selected.onerror = () => reject(selected.error);
    });
    const seed = await open();
    await new Promise<void>((resolve, reject) => {
      const tx = seed.transaction('focus', 'readwrite');
      tx.objectStore('focus').put(corrupt, 'current');
      tx.oncomplete = () => { seed.close(); resolve(); };
      tx.onabort = () => { seed.close(); reject(tx.error); };
    });

    const store = createFocusDatabase(indexedDB, isFocusRun);
    const invalid = await store.read();
    let invoked = false;
    const replacement = await store.transact(() => {
      invoked = true;
      return { kind: 'put', next: startFocusTimer('replacement', { mode: 'countdown', minutes: 2 }, begin), result: true };
    });

    const raw = await open();
    const retained = await new Promise<unknown>((resolve, reject) => {
      const tx = raw.transaction('focus', 'readonly');
      const value = tx.objectStore('focus').get('current');
      tx.oncomplete = () => { raw.close(); resolve(value.result); };
      tx.onabort = () => { raw.close(); reject(tx.error); };
    });
    return { invalid, replacement, invoked, retained, study: localStorage.getItem('tally.data') };
  }, { prefix: PREFIX, corrupt, begin: BEGIN });
  expect(observed).toEqual({
    invalid: { status: 'invalid-state' }, replacement: { status: 'invalid-state' },
    invoked: false, retained: corrupt, study: STUDY,
  });
});
