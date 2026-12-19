import { expect, test, type Page } from '@playwright/test';
import type { createProfileDatabase } from '../../src/storage/profileDatabase';
import type { ProfileRequest } from '../../src/storage/profileModel';

declare global {
  interface Window { profileTest: ReturnType<typeof createProfileDatabase> }
}

const entry = '/tests/qa/study-authority-fixture.html';
const epochMs = Date.UTC(2026, 11, 19, 10);
const expected = { profile: 'fictional', epoch: 0, revision: 0 };
const start: ProfileRequest = {
  token: 'start', expected,
  command: { kind: 'start-focus', id: 'run-1', epochMs, config: { mode: 'countdown', minutes: 25 }, subject: 'Maths', topic: '' },
};
const add: ProfileRequest = {
  expected: { ...expected, revision: 1 }, token: 'manual', command: { kind: 'add-session', session: {
    id: 'e145ee37-881d-4263-93f9-2af31ce54c87', createdAt: epochMs, studyDate: '2026-12-19',
    minutes: 10, subject: 'Science', confidence: 3,
  } },
};
const finish: ProfileRequest = {
  expected: add.expected, token: 'finish', command: {
    kind: 'advance-focus', id: 'run-1', revision: 0, action: { type: 'tick' },
    reading: { kind: 'recovery', epochMs: epochMs + 33 * 60_000 },
  },
};

async function open(page: Page) {
  await page.goto(entry);
  await page.evaluate(async path => {
    const { createProfileDatabase } = await import(path);
    window.profileTest = createProfileDatabase(indexedDB);
  }, '/src/storage/profileDatabase.ts');
}
const read = (page: Page) => page.evaluate(() => window.profileTest.read());
const submit = (page: Page, request: ProfileRequest) => page.evaluate(p => window.profileTest.mutate(p), request);

test('a frozen review survives reload and two confirmations create exactly one History entry', async ({ page, context }) => {
  await open(page);
  expect(await page.evaluate(() => window.profileTest.initialize('fictional'))).toMatchObject({ status: 'committed' });
  await submit(page, start);
  const done = await submit(page, finish);
  if (done.status !== 'committed' || add.command.kind !== 'add-session') throw Error('Expected completed timer');
  const corrected = { ...add.command.session, subject: 'Reviewed maths', minutes: 24 };
  const prepared = await submit(page, {
    expected: done.value.stamp, token: 'prepare',
    command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [corrected] },
  });
  if (prepared.status !== 'committed') throw Error('Review was not frozen');
  expect(prepared.value.data.sessions).toEqual([]);
  const other = await context.newPage();
  await open(other);
  await open(page);
  expect(await read(page)).toEqual(prepared);
  const confirmation: ProfileRequest = {
    expected: prepared.value.stamp, token: 'first',
    command: { kind: 'confirm-review', id: 'run-1', confirm: true },
  };
  const outcomes = await Promise.all([submit(page, confirmation), submit(other, { ...confirmation, token: 'second' })]);
  expect(outcomes.map(result => result.status).sort()).toEqual(['blocked', 'committed']);
  await open(other);
  const saved = await read(other);
  if (saved.status !== 'committed') throw Error('Cannot read confirmed profile');
  expect(saved.value.data.sessions).toEqual([corrected]);
  expect(saved.value.focus.pending).toEqual([]);
  expect(saved.value.receipts.filter(item => item.effect === 'confirm-review')).toHaveLength(1);
  expect(await submit(other, { ...confirmation, token: 'third', expected: saved.value.stamp }))
    .toEqual({ status: 'blocked', reason: 'invalid-command' });
  expect(await read(other)).toEqual(saved);
});

for (const fault of ['quota', 'abort'] as const) {
  test(`${fault} during a write preserves the previous timer and its receipt`, async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.profileTest.initialize('fictional'));
    const stable = await submit(page, start);
    expect(stable.status).toBe('committed');
    const failed = await page.evaluate(async ({ fault, proposal }) => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(value: unknown, key?: IDBValidKey) {
        if (fault === 'quota') throw new DOMException('Fictional full disk', 'QuotaExceededError');
        const write = put.call(this, value, key);
        write.addEventListener('success', () => this.transaction.abort(), { once: true });
        return write;
      };
      try { return await window.profileTest.mutate(proposal); }
      finally { IDBObjectStore.prototype.put = put; }
    }, { fault, proposal: finish });
    expect(failed).toEqual({ status: 'transaction-failed' });
    await open(page);
    expect(await read(page)).toEqual(stable);
    expect(await submit(page, finish)).toMatchObject({ status: 'committed', value: {
      focus: { run: null, pending: [{ review: { runId: 'run-1' } }] }, data: { sessions: [] },
    } });
  });
}

test('a lost completion signal is reconciled by exact readback without repeating the write', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.profileTest.initialize('fictional'));
  const result = await page.evaluate(async proposal => {
    const transaction = IDBDatabase.prototype.transaction;
    let writes = 0;
    IDBDatabase.prototype.transaction = function(...args: Parameters<typeof transaction>) {
      const tx = transaction.apply(this, args);
      if (tx.mode === 'readwrite') {
        writes++;
        Object.defineProperty(tx, 'oncomplete', { configurable: true, set: () => undefined });
      }
      return tx;
    };
    try { return { response: await window.profileTest.mutate(proposal), writes }; }
    finally { IDBDatabase.prototype.transaction = transaction; }
  }, start);
  expect(result.writes).toBe(1);
  expect(result.response).toMatchObject({ status: 'committed', value: { receipts: [{ token: start.token }] } });
  await open(page);
  expect(await read(page)).toEqual(result.response);
  expect(await submit(page, start)).toEqual({ status: 'blocked', reason: 'stale' });
});

test('Study and Focus share a revision, survive reload and reject pre-reset tabs', async ({ page, context }) => {
  await open(page);
  const other = await context.newPage();
  await open(other);
  expect(await read(page)).toEqual({ status: 'uninitialized' });
  await page.evaluate(() => localStorage.setItem('tally.data', 'fictional legacy bytes'));
  expect(await page.evaluate(() => window.profileTest.initialize('fictional'))).toMatchObject({ status: 'committed' });
  expect(await submit(page, start)).toMatchObject({ status: 'committed' });
  const results = await Promise.all([submit(page, add), submit(other, finish)]);
  expect(results.map(item => item.status).sort()).toEqual(['blocked', 'committed']);
  const refused = results[0].status === 'blocked' ? add : finish;
  expect(results.find(item => item.status === 'blocked')).toEqual({ status: 'blocked', reason: 'stale' });
  // Simulate a fresh, explicit action only after inspecting the winning state.
  const fresh = await read(other);
  if (fresh.status !== 'committed') throw new Error('No verified winning snapshot');
  expect(fresh.value.stamp.revision).toBe(2);
  expect(await submit(other, { ...refused, expected: fresh.value.stamp, token: 'confirmed-again' }))
    .toMatchObject({ status: 'committed' });
  await open(page);
  const saved = await read(page);
  if (saved.status !== 'committed') throw new Error('Reload did not retrieve the profile');
  expect(saved.value.data.sessions.map(row => row.subject)).toEqual(['Science']);
  expect(saved.value.focus.pending).toMatchObject([{ review: { runId: 'run-1', rounds: [{ activeMs: 1500000 }] } }]);
  expect(saved.value.receipts).toHaveLength(3);
  const reset: ProfileRequest = { token: 'reset', expected: saved.value.stamp,
    command: { kind: 'reset', confirmation: 'clear-entire-profile' } };
  expect(await submit(page, reset)).toMatchObject({ status: 'committed', value: {
    stamp: { epoch: 1, revision: 0 }, data: { sessions: [] }, focus: { run: null, pending: [] },
  } });
  expect(await submit(other, start)).toEqual({ status: 'blocked', reason: 'stale' });
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe('fictional legacy bytes');
});
