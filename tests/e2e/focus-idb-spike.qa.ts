import { readFile } from 'node:fs/promises';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import ts from 'typescript';

const TEST_MODULE = '/focus-database-probe.js';
const WRITES = 500;
const REPEATS = 20;
type FocusDatabaseModule = typeof import('../../src/storage/focusDatabase');

async function enableProbe(context: BrowserContext) {
  const source = await readFile(new URL('../../src/storage/focusDatabase.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
  });
  await context.route('**/focus-database-probe.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript', body: outputText,
  }));
}

test.describe('S0 fallback: a Focus-only IndexedDB transaction', () => {
  for (let trial = 1; trial <= REPEATS; trial++) {
    test(`two tabs preserve 1,000 IndexedDB increments (trial ${trial})`, async ({ context, page, browser }) => {
      await enableProbe(context);
      const peer = await context.newPage();
      const participants = new Set<Page>();
      let release!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      await context.exposeBinding('arriveAtTallyIdbSpike', async ({ page: participant }) => {
        participants.add(participant);
        if (participants.has(page) && participants.has(peer)) release();
        await gate;
      });
      await Promise.all([page.goto('/#/home'), peer.goto('/#/home')]);
      const study = '{"schemaVersion":1,"sessions":[],"goalMinutes":600,"theme":"system"}';
      await page.evaluate((raw) => localStorage.setItem('tally.data', raw), study);

      const traces = await Promise.all([page, peer].map((tab) => tab.evaluate(
        async ({ module, writes }) => {
          const { createFocusDatabase } = await import(module) as FocusDatabaseModule;
          const store = createFocusDatabase(indexedDB, (value): value is number =>
            typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
          await (window as typeof window & { arriveAtTallyIdbSpike: () => Promise<void> }).arriveAtTallyIdbSpike();
          const trace: number[] = [];
          for (let i = 0; i < writes; i++) {
            const outcome = await store.transact((value) => {
              const next = (value ?? 0) + 1;
              return { kind: 'put', next, result: next };
            });
            if (outcome.status !== 'committed') throw new Error(`Transaction not committed: ${outcome.status}`);
            trace.push(outcome.value);
          }
          return trace;
        },
        { module: TEST_MODULE, writes: WRITES },
      )));
      expect(participants.size).toBe(2);
      expect(traces.map((trace) => trace.length)).toEqual([WRITES, WRITES]);
      await Promise.all([page.reload(), peer.reload()]);
      const persisted = await Promise.all([page, peer].map((tab) => tab.evaluate(async (module) => {
        const { createFocusDatabase } = await import(module) as FocusDatabaseModule;
        const store = createFocusDatabase(indexedDB, (value): value is number => typeof value === 'number');
        return { focus: await store.read(), study: localStorage.getItem('tally.data') };
      }, TEST_MODULE)));
      expect(traces.flat().sort((a, b) => a - b), `${browser.version()} transaction trace`)
        .toEqual(Array.from({ length: WRITES * 2 }, (_, i) => i + 1));
      for (const tab of persisted) {
        expect(tab).toEqual({ focus: { status: 'committed', value: WRITES * 2 }, study });
      }
    });
  }

  test('throws and validation failures never acknowledge or replace Focus state', async ({ context, page }) => {
    await enableProbe(context);
    await page.goto('/#/home');
    const observed = await page.evaluate(async (module) => {
      const { createFocusDatabase } = await import(module) as FocusDatabaseModule;
      const store = createFocusDatabase(indexedDB, (value): value is number =>
        typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
      const original = await store.transact(() => ({ kind: 'put', next: 5, result: true }));
      const thrown = await store.transact(() => { throw new Error('cancel'); });
      const invalid = await store.transact(() => ({ kind: 'put', next: -1, result: true }));
      const unavailable = await createFocusDatabase(undefined, (value): value is number => typeof value === 'number').read();
      return { original, thrown, invalid, unavailable, persisted: await store.read() };
    }, TEST_MODULE);
    expect(observed).toEqual({
      original: { status: 'committed', value: true }, thrown: { status: 'transaction-failed' },
      invalid: { status: 'invalid-state' }, unavailable: { status: 'storage-unavailable' },
      persisted: { status: 'committed', value: 5 },
    });
  });
});
