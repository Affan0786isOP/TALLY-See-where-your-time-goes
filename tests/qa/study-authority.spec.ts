import { expect, test, type Page } from '@playwright/test';
import type { AuthorityData, AuthorityRequest, AuthorityStamp } from '../../src/storage/studyAuthorityModel';

const entry = '/tests/qa/study-authority-fixture.html';
const stamp: AuthorityStamp = { profile: 'fictional-profile', epoch: 0, revision: 0 };
const seed = {
  id: 'e145ee37-881d-4263-93f9-2af31ce54c87', studyDate: '2026-12-19', createdAt: 1,
  subject: 'Synthetic baseline', minutes: 1439, confidence: 4,
};
const data: AuthorityData = {
  schemaVersion: 1, sessions: [seed], goalMinutes: 540, theme: 'dark',
  exams: [{ id: 'e145ee37-881d-4263-93f9-2af31ce54c88', name: 'Synthetic exam', subject: 'Maths', examDate: '2026-12-23' }],
};
const add = (token: string, suffix: string): AuthorityRequest => ({
  token, expected: stamp,
  command: { kind: 'add-session',
    session: { ...seed, id: 'e145ee37-881d-4263-93f9-2af31ce54c' + suffix, minutes: 1 },
  },
});
const submit = (page: Page, proposal: AuthorityRequest) =>
  page.evaluate(p => window.tallyAuthorityQa.mutate(p), proposal);
const read = (page: Page) => page.evaluate(() => window.tallyAuthorityQa.read());
async function open(page: Page) {
  await page.goto(entry);
  await expect(page.getByRole('heading', { name: 'Synthetic atomic study authority' })).toBeVisible();
  await page.waitForFunction(() => !!window.tallyAuthorityQa);
}
function initialize(page: Page, initial: AuthorityData = data) {
  return page.evaluate(p => window.tallyAuthorityQa.initialize(p.profile, p.initial), { profile: stamp.profile, initial });
}
function proof(page: Page, proposal: AuthorityRequest) {
  return page.evaluate(p => window.tallyAuthorityQa.readReceipt(p), {
    token: proposal.token, before: proposal.expected, effect: proposal.command.kind,
  });
}

test('simultaneous tabs at the cap acknowledge one durable change; stale proposal and receipt never overwrite', async ({ page, context }) => {
  await open(page);
  expect((await initialize(page)).status).toBe('committed');
  const peer = await context.newPage();
  await open(peer);
  const proposals = [add('alpha', '91'), add('beta', '92')] as const;
  const results = await Promise.all([submit(page, proposals[0]), submit(peer, proposals[1])]);
  const won = results.findIndex(result => result.status === 'committed');
  expect(won).not.toBe(-1);
  expect(results[1 - won]).toEqual({ status: 'blocked', reason: 'stale' });

  const observer = await context.newPage();
  await open(observer);
  const result = await read(observer);
  expect(result.status).toBe('committed');
  if (result.status !== 'committed') throw new Error('Missing candidate');
  expect(result.value.stamp.revision).toBe(1);
  expect(result.value.data.sessions.reduce((sum, row) => sum + row.minutes, 0)).toBe(1440);
  expect(result.value.data.sessions).toHaveLength(2);
  const winner = proposals[won]!;
  expect(result.value.data.sessions).toContainEqual(winner.command.kind === 'add-session' ? winner.command.session : null);
  expect(result.value.data).toMatchObject({ exams: data.exams, goalMinutes: data.goalMinutes, theme: data.theme });
  expect(await proof(observer, winner)).toEqual({ status: 'committed', value: result.value.receipts[0] });
  expect(await proof(observer, proposals[1 - won]!)).toEqual({ status: 'committed', value: null });
  expect(await submit(peer, { ...winner, expected: result.value.stamp })).toEqual({ status: 'blocked', reason: 'duplicate-token' });
  const loser = proposals[1 - won]!;
  expect(await submit(peer, { ...loser, expected: result.value.stamp })).toEqual({ status: 'blocked', reason: 'invalid-command' });
});

test('abort after request success rolls back the data and proof, not just a counter', async ({ page, context }) => {
  await open(page);
  await initialize(page);
  const proposal = add('abort', '91');
  expect(await page.evaluate(p => window.tallyAuthorityQa.abortAfterPut(p), proposal)).toEqual({ status: 'transaction-failed' });
  const observer = await context.newPage();
  await open(observer);
  expect(await read(observer)).toEqual({ status: 'committed', value: { version: 1, stamp, data, receipts: [] } });
  expect(await proof(observer, proposal)).toEqual({ status: 'committed', value: null });
});

test('lost acknowledgement is uncertain until exact readback; no replay or duplicate', async ({ page, context }) => {
  await open(page);
  const initial = await initialize(page);
  if (initial.status !== 'committed') throw new Error('Missing initial snapshot');
  const proposal = add('delayed', '91');
  expect(await page.evaluate(p => window.tallyAuthorityQa.delayAcknowledgement(p), proposal)).toEqual({ status: 'uncertain' });
  const peer = await context.newPage();
  await open(peer);
  const found = await proof(peer, proposal);
  const verify = (request: AuthorityRequest) => peer.evaluate(({ before, request }) =>
    window.tallyAuthorityQa.verifyMutation(before, request), { before: initial.value, request });
  expect(await verify(add('delayed', '92'))).toEqual({ status: 'uncertain' });
  expect(await verify(proposal)).toMatchObject({ status: 'committed', value: { stamp: { revision: 1 } } });
  expect(found).toMatchObject({ status: 'committed', value: { token: 'delayed', before: stamp, after: { revision: 1 } } });
  expect(await proof(peer, { ...proposal, expected: { ...stamp, revision: 1 } })).toEqual({ status: 'committed', value: null });
  expect(await submit(peer, proposal)).toEqual({ status: 'blocked', reason: 'duplicate-token' });
  expect(await read(peer)).toMatchObject({ status: 'committed', value: { stamp: { revision: 1 }, receipts: [found.status === 'committed' && found.value] } });
});

test('reset fences pre-reset draft, clears study data, retains only metadata proof', async ({ page, context }) => {
  await open(page);
  await initialize(page);
  const peer = await context.newPage();
  await open(peer);
  const cleared = await submit(page, { token: 'reset', expected: stamp, command: { kind: 'reset', confirmation: 'clear-study-profile' } });
  expect(cleared).toMatchObject({ status: 'committed', value: { after: { epoch: 1, revision: 0 } } });
  expect(await submit(peer, add('old', '91'))).toEqual({ status: 'blocked', reason: 'stale' });
  await peer.reload();
  await peer.waitForFunction(() => !!window.tallyAuthorityQa);
  const after = await read(peer);
  expect(after).toMatchObject({ status: 'committed', value: {
    data: { sessions: [], exams: [], goalMinutes: 600, theme: 'system' }, stamp: { epoch: 1, revision: 0 },
  } });
  expect(JSON.stringify(after)).not.toContain('Synthetic');
  expect(await initialize(peer)).toEqual({ status: 'blocked', reason: 'already-initialized' });
});

test('unknown persisted format stays untouched after attempted mutation and initialization', async ({ page }) => {
  await open(page);
  await initialize(page);
  const unsupported = { version: 900, marker: 'leave alone' };
  await page.evaluate(v => window.tallyAuthorityQa.replaceForQa(v), unsupported);
  expect(await read(page)).toEqual({ status: 'invalid-state' });
  expect(await submit(page, add('blocked', '91'))).toEqual({ status: 'invalid-state' });
  expect(await initialize(page)).toEqual({ status: 'invalid-state' });
  // Read raw through native IDB, not through an adapter repair path.
  const intact = await page.evaluate(() => new Promise<unknown>((resolve, reject) => {
    const open = indexedDB.open('tally.qa.study-authority.browser-probe', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('candidate');
      const req = tx.objectStore('candidate').get('current');
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
  expect(intact).toEqual(unsupported);
});

test('discovery, proof lookup and a premature write leave an absent database absent', async ({ page }) => {
  await open(page);
  const inventory = () => page.evaluate(async () => (await indexedDB.databases()).map(db => db.name));
  const proposal = add('premature', '91');
  const before = await inventory();
  expect(before).not.toContain('tally.qa.study-authority.browser-probe');
  expect(await read(page)).toEqual({ status: 'uninitialized' });
  expect(await proof(page, proposal)).toEqual({ status: 'uninitialized' });
  expect(await submit(page, proposal)).toEqual({ status: 'uninitialized' });
  await open(page);
  expect(await inventory()).toEqual(before);
  expect((await initialize(page)).status).toBe('committed');
  expect(await inventory()).toContain('tally.qa.study-authority.browser-probe');
});

test('unrecognized rows block initialization and mutation even without a current snapshot', async ({ page }) => {
  await open(page);
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('tally.qa.study-authority.browser-probe', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('candidate').put('preserve', 'foreign');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => { open.result.close(); resolve(); };
  }));
  expect(await read(page)).toEqual({ status: 'invalid-state' });
  expect(await initialize(page)).toEqual({ status: 'invalid-state' });
  expect(await submit(page, add('blocked', '91'))).toEqual({ status: 'invalid-state' });
  await open(page);
  expect(await read(page)).toEqual({ status: 'invalid-state' });
});

test('explicit edit, goal, exam, and delete preserve unrelated fields and previous receipts', async ({ page }) => {
  await open(page);
  await initialize(page);
  const commands: AuthorityRequest['command'][] = [
    { kind: 'edit-session', session: { ...seed, minutes: 45 } },
    { kind: 'set-goal', minutes: 700 },
    { kind: 'edit-exam', exam: { ...data.exams[0]!, name: 'Changed exam' } },
    { kind: 'delete-session', id: seed.id },
    { kind: 'delete-exam', id: data.exams[0]!.id },
  ];
  for (const [revision, command] of commands.entries()) {
    const result = await submit(page, { expected: { ...stamp, revision }, token: 'operation-' + revision, command });
    expect(result).toMatchObject({ status: 'committed', value: { after: { revision: revision + 1 } } });
  }
  const result = await read(page);
  expect(result).toMatchObject({ status: 'committed', value: {
    data: { sessions: [], exams: [], goalMinutes: 700, theme: 'dark' }, stamp: { revision: 5 },
  } });
  expect(await proof(page, { expected: stamp, token: 'operation-0', command: commands[0]! }))
    .toMatchObject({ status: 'committed', value: { before: stamp, after: { revision: 1 } } });
});
