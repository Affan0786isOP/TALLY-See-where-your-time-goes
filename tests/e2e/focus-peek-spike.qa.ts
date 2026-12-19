import { readFile } from 'node:fs/promises';
import { expect, test, type BrowserContext } from '@playwright/test';
import ts from 'typescript';

const PEEK = '/focus-peek-probe.js';
const WRITER = '/focus-writer-probe.js';
type PeekModule = typeof import('../../src/storage/focusDatabasePeek');
type WriterModule = typeof import('../../src/storage/focusDatabase');

async function serveProbe(context: BrowserContext, path: string, file: string) {
  const source = await readFile(new URL(file, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
  });
  await context.route('**' + path, route => route.fulfill({
    status: 200, contentType: 'application/javascript', body: outputText,
  }));
}

test.beforeEach(async ({ context, page }) => {
  await serveProbe(context, PEEK, '../../src/storage/focusDatabasePeek.ts');
  await serveProbe(context, WRITER, '../../src/storage/focusDatabase.ts');
  await page.goto('/#/home');
});

test('a fresh peek does not open or create a Focus database', async ({ page }) => {
  const result = await page.evaluate(async (url) => {
    const { peekFocusDatabase } = await import(url) as PeekModule;
    const before = await indexedDB.databases();
    let opens = 0;
    const value = await peekFocusDatabase({
      databases: indexedDB.databases.bind(indexedDB),
      open(name, version) { opens++; return indexedDB.open(name, version); },
    });
    return { before, value, opens, after: await indexedDB.databases() };
  }, PEEK);
  expect(result).toEqual({ before: [], value: { status: 'absent' }, opens: 0, after: [] });
});

test('count distinguishes the real adapter’s empty store from any occupied Focus state', async ({ page }) => {
  const observed = await page.evaluate(async ({ peek, writer }) => {
    const { peekFocusDatabase } = await import(peek) as PeekModule;
    const { createFocusDatabase } = await import(writer) as WriterModule;
    const db = createFocusDatabase(indexedDB, (value): value is string => typeof value === 'string');
    const study = '{"schemaVersion":1,"sessions":[],"goalMinutes":600,"theme":"system"}';
    localStorage.setItem('tally.data', study);
    const seed = await db.read();
    const empty = await peekFocusDatabase(indexedDB);
    const put = await db.transact(() => ({ kind: 'put', next: 'fixture with unknown shape', result: true }));
    const occupied = await peekFocusDatabase(indexedDB);
    return { seed, empty, put, occupied, unchanged: localStorage.getItem('tally.data') === study,
      inventory: await indexedDB.databases() };
  }, { peek: PEEK, writer: WRITER });
  expect(observed).toEqual({
    seed: { status: 'committed', value: null }, empty: { status: 'empty' },
    put: { status: 'committed', value: true }, occupied: { status: 'occupied' },
    unchanged: true, inventory: [{ name: 'tally.focus', version: 1 }],
  });
});

test('a deletion after inventory is pending and never recreates the database', async ({ page }) => {
  const observed = await page.evaluate(async ({ peek, writer }) => {
    const { peekFocusDatabase } = await import(peek) as PeekModule;
    const { createFocusDatabase } = await import(writer) as WriterModule;
    await createFocusDatabase(indexedDB, (value): value is string => typeof value === 'string').read();
    let afterAbort!: () => void;
    const abortFinished = new Promise<void>(resolve => { afterAbort = resolve; });
    const status = await peekFocusDatabase({
      async databases() {
        const before = await indexedDB.databases();
        await new Promise<void>((resolve, reject) => {
          const deletion = indexedDB.deleteDatabase('tally.focus');
          deletion.onsuccess = () => resolve();
          deletion.onerror = () => reject(deletion.error);
        });
        return before;
      },
      open(name) {
        const open = indexedDB.open(name);
        open.addEventListener('error', afterAbort, { once: true });
        // If the probe ever mistakenly allows creation, fail rather than hang.
        open.addEventListener('success', () => afterAbort(), { once: true });
        return open;
      },
    });
    await abortFinished;
    return { status, inventory: await indexedDB.databases() };
  }, { peek: PEEK, writer: WRITER });
  expect(observed).toEqual({ status: { status: 'pending', reason: 'database-changed' }, inventory: [] });
});

test('a newer version appearing after inventory is not classified as empty', async ({ page }) => {
  const observed = await page.evaluate(async ({ peek, writer }) => {
    const { peekFocusDatabase } = await import(peek) as PeekModule;
    const { createFocusDatabase } = await import(writer) as WriterModule;
    await createFocusDatabase(indexedDB, (value): value is string => typeof value === 'string').read();
    const pending = await peekFocusDatabase({
      async databases() {
        const inventory = await indexedDB.databases();
        await new Promise<void>((resolve, reject) => {
          const upgraded = indexedDB.open('tally.focus', 2);
          upgraded.onsuccess = () => { upgraded.result.close(); resolve(); };
          upgraded.onerror = () => reject(upgraded.error);
        });
        return inventory;
      },
      open: indexedDB.open.bind(indexedDB),
    });
    return { pending, nextPeek: await peekFocusDatabase(indexedDB), inventory: await indexedDB.databases() };
  }, { peek: PEEK, writer: WRITER });
  expect(observed).toEqual({
    pending: { status: 'pending', reason: 'database-changed' },
    nextPeek: { status: 'incompatible', reason: 'database-version' },
    inventory: [{ name: 'tally.focus', version: 2 }],
  });
});

test('an unrecognised store layout fails closed without changes', async ({ page }) => {
  const observed = await page.evaluate(async (url) => {
    const { peekFocusDatabase } = await import(url) as PeekModule;
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('tally.focus', 1);
      open.onupgradeneeded = () => { open.result.createObjectStore('different'); };
      open.onsuccess = () => { open.result.close(); resolve(); };
      open.onerror = () => reject(open.error);
    });
    return { value: await peekFocusDatabase(indexedDB), inventory: await indexedDB.databases() };
  }, PEEK);
  expect(observed).toEqual({
    value: { status: 'incompatible', reason: 'database-layout' },
    inventory: [{ name: 'tally.focus', version: 1 }],
  });
});
