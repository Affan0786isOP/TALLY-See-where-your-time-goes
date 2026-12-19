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
