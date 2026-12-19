import { expect, test, type Page } from '@playwright/test';
import type { AuthorityStamp } from '../../src/storage/studyAuthorityModel';
import { databaseName } from './unified-profile-authority';

const fixture = '/tests/qa/unified-profile-authority-fixture.html';
const fakeSession = { id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-19',
  createdAt: 42, subject: 'Fictional study', minutes: 25, confidence: 4 };
const fakeDraft = { id: 'fictional-focus-review', activeMs: 65000 };
const inspect = (page: Page) => page.evaluate(() => window.qaUnifiedAuthority.inspect());
type Proposal = Parameters<Window['qaUnifiedAuthority']['mutate']>[0];
const mutate = (page: Page, draft: Proposal) => page.evaluate(draft => window.qaUnifiedAuthority.mutate(draft), draft);

function committed<T>(result: { kind: string } | { kind: 'committed'; value: T }) {
  if (result.kind !== 'committed' || !('value' in result)) throw Error('Expected the transaction to commit');
  return result.value;
}
const add = (expected: AuthorityStamp, token = 'study-write'): Proposal => ({
  expected, token, command: { kind: 'add', session: fakeSession },
});
const queue = (expected: AuthorityStamp): Proposal => ({
  expected, token: 'focus-write', command: { kind: 'queue-review', draft: fakeDraft },
});

test('empty observation does not initialize; two tabs race under one stamp, keep a review uncredited, and fence reset', async ({ page, context }) => {
  await page.goto(fixture);
  await expect(page.getByRole('heading', { name: 'Fictional profile authority' })).toBeVisible();
  expect(await inspect(page)).toEqual({ kind: 'uninitialized' });
  expect(await page.evaluate(name => indexedDB.databases().then(dbs => dbs.some(db => db.name === name)), databaseName)).toBe(false);

  const seeded = await page.evaluate(() => window.qaUnifiedAuthority.initialize());
  if (seeded.kind !== 'committed') throw Error('Expected isolated profile initialization');
  const first = seeded.value.stamp;
  const peer = await context.newPage();
  await peer.goto(fixture);
  expect(committed(await inspect(peer)).stamp).toEqual(first);

  const racing = await Promise.all([mutate(page, add(first)), mutate(peer, queue(first))]);
  expect(racing.filter(result => result.kind === 'committed')).toHaveLength(1);
  expect(racing.filter(result => result.kind === 'blocked')).toEqual([{ kind: 'blocked', reason: 'stale' }]);
  const afterRace = committed(await inspect(page));
  const studyWon = racing[0]?.kind === 'committed';
  expect(afterRace.sessions).toEqual(studyWon ? [fakeSession] : []);
  expect(afterRace.pending).toEqual(studyWon ? [] : [fakeDraft]);
  expect(afterRace.stamp.revision).toBe(1);
  expect(afterRace.receipts.map(effect => effect.kind)).toEqual([studyWon ? 'add' : 'queue-review']);

  // This is an explicit reviewed action with a new observation, not automatic retry.
  const next = studyWon ? queue(afterRace.stamp) : add(afterRace.stamp);
  expect((await mutate(studyWon ? peer : page, next)).kind).toBe('committed');
  const beforeReset = committed(await inspect(peer));
  expect(beforeReset.pending).toEqual([fakeDraft]);
  expect(beforeReset.sessions.reduce((time, row) => time + row.minutes, 0)).toBe(25);
  expect(beforeReset.receipts).toHaveLength(2);

  const reset = {
    expected: beforeReset.stamp, token: 'clear-reviewed', command: { kind: 'reset', confirm: true },
  } satisfies Proposal;
  const resetReceipt = await mutate(page, reset);
  expect(resetReceipt).toMatchObject({
    kind: 'committed', value: { token: 'clear-reviewed', after: { epoch: 1, revision: 0 } },
  });
  expect(await mutate(peer, add(beforeReset.stamp, 'stale-study'))).toEqual({ kind: 'blocked', reason: 'stale' });
  expect(await mutate(peer, queue(beforeReset.stamp))).toEqual({ kind: 'blocked', reason: 'stale' });
  const cleared = committed(await inspect(peer));
  expect(cleared.sessions).toEqual([]);
  expect(cleared.pending).toEqual([]);
  expect(cleared.receipts).toEqual([committed(resetReceipt)]);

  await peer.reload();
  expect(await inspect(peer)).toEqual({ kind: 'committed', value: cleared });
  expect(await mutate(peer, { ...reset, expected: cleared.stamp })).toEqual({ kind: 'blocked', reason: 'repeated-token' });
  expect(await mutate(peer, add(cleared.stamp, 'fresh-study'))).toMatchObject({ kind: 'committed' });
  expect(committed(await inspect(page)).pending).toEqual([]);
});

test('a put success followed by commit abort acknowledges nothing, then an independent fresh write works', async ({ page, context }) => {
  await page.goto(fixture);
  const initialized = await page.evaluate(() => window.qaUnifiedAuthority.initialize());
  const first = committed(initialized);
  const observer = await context.newPage();
  await observer.goto(fixture);
  await page.evaluate(() => {
    const realPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      IDBObjectStore.prototype.put = realPut;
      const request = realPut.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort(), { once: true });
      return request;
    };
  });

  expect(await mutate(page, add(first.stamp))).toEqual({ kind: 'failed' });
  expect(await inspect(observer)).toEqual(initialized);
  expect(committed(await inspect(observer)).receipts).toEqual([]);

  const afterReadback = committed(await inspect(observer));
  const fresh = await mutate(observer, add(afterReadback.stamp, 'explicit-fresh-id'));
  expect(fresh).toMatchObject({ kind: 'committed', value: { token: 'explicit-fresh-id', after: { epoch: 0, revision: 1 } } });
  expect(committed(await inspect(page)).sessions).toEqual([fakeSession]);
});
