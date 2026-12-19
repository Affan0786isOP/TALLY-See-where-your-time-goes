import { expect, test, type Page } from '@playwright/test';

const fixture = '/tests/qa/exam-change-authority-fixture.html';
const legacy = { primary: ' unchanged synthetic study ', recovery: ' unchanged synthetic recovery ' };
const previous = 'Fictional baseline exam';
const updated = 'Same exam ID updated by a peer';
const id = '4eed5079-909d-402c-aaf4-4e29e44a216b';
const edit = (page: Page) => page.getByRole('dialog', { name: 'Edit exam' });
const deletion = (page: Page) => page.getByRole('dialog', { name: 'Delete this exam?' });
const entry = (seed?: boolean) => fixture + (seed ? '?seed=fictional' : '') + '#/study-tools';

async function startEdit(page: Page) {
  await page.getByRole('button', { name: 'Edit ' + previous, exact: true }).click();
  await expect(edit(page)).toBeVisible();
  return edit(page);
}
async function startDelete(page: Page, name: string) {
  await page.getByRole('button', { name: 'Delete ' + name, exact: true }).click();
  await expect(deletion(page)).toBeVisible();
  return deletion(page);
}

test('exact stale edit and delete are refused, fresh delete proves a receipt', async ({ page, context }) => {
  await page.addInitScript(value => {
    localStorage.setItem('tally.data', value.primary);
    localStorage.setItem('tally.recovery', value.recovery);
  }, legacy);
  await page.goto(entry(true));
  await expect(page.getByText(previous, { exact: true })).toBeVisible();
  const peer = await context.newPage();
  const writer = await context.newPage();
  await Promise.all([peer.goto(entry()), writer.goto(entry())]);

  const [stale, staleDelete, winning] = await Promise.all([
    startEdit(page), startDelete(peer, previous), startEdit(writer),
  ]);
  await stale.getByLabel('Exam name').fill('  Keep this uncommitted name  ');
  await stale.getByLabel('Subject (optional)').fill('  Keep this uncommitted subject  ');
  await stale.getByLabel('Exam date').fill('2026-12-28');
  expect(await Promise.all([page, peer, writer].map(tab =>
    tab.evaluate(() => window.qaExamChange.opened?.revision)))).toEqual([0, 0, 0]);

  await winning.getByLabel('Exam name').fill(updated);
  await winning.getByLabel('Subject (optional)').fill('Changed subject');
  await winning.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(winning).toBeHidden();
  await expect(writer.getByText('Exam updated.', { exact: true })).toBeVisible();

  await Promise.all([
    stale.getByRole('button', { name: 'Save changes', exact: true }).click(),
    staleDelete.getByRole('button', { name: 'Delete exam', exact: true }).click(),
  ]);
  await expect(stale.getByRole('alert')).toContainText('Your exam could not be saved');
  await expect(stale.getByLabel('Exam name')).toHaveValue('  Keep this uncommitted name  ');
  await expect(stale.getByLabel('Subject (optional)')).toHaveValue('  Keep this uncommitted subject  ');
  await expect(stale.getByLabel('Exam date')).toHaveValue('2026-12-28');
  await expect(staleDelete.getByRole('alert')).toContainText('This deletion was not applied.');
  await expect(page.getByText('Exam updated.', { exact: true })).toHaveCount(0);
  await expect(peer.getByText('Exam deleted.', { exact: true })).toHaveCount(0);
  const refused = await Promise.all([page, peer].map(tab => tab.evaluate(() => window.qaExamChange.attempts.map(a => a.decision))));
  expect(refused).toEqual([['stale'], ['stale']]);

  const observer = await context.newPage();
  await observer.goto(entry());
  await expect(observer.getByText(updated, { exact: true })).toBeVisible();
  expect(await observer.evaluate(() => window.qaExamChange.read())).toMatchObject({
    status: 'committed', value: { stamp: { epoch: 0, revision: 1 }, data: { exams: [
      { id, name: updated, subject: 'Changed subject', examDate: '2026-12-20' },
    ] }, receipts: [{ effect: 'edit-exam' }] },
  });
  for (const tab of [page, peer, writer]) {
    const proof = await tab.evaluate(() => window.qaExamChange.attempts[0]!.proof);
    expect(await observer.evaluate(candidate => window.qaExamChange.readReceipt(candidate), proof))
      .toEqual({ status: 'committed', value: tab === writer
        ? { ...proof, after: { profile: 'fictional-exam-change', epoch: 0, revision: 1 } } : null });
  }

  const fresh = await startDelete(observer, updated);
  await fresh.getByRole('button', { name: 'Delete exam', exact: true }).click();
  await expect(fresh).toBeHidden();
  await expect(observer.getByText('Exam deleted.', { exact: true })).toBeVisible();
  const deleted = await observer.evaluate(() => window.qaExamChange.attempts[0]!.proof);
  expect(await observer.evaluate(proof => window.qaExamChange.readReceipt(proof), deleted))
    .toEqual({ status: 'committed', value: { ...deleted, after: { profile: 'fictional-exam-change', epoch: 0, revision: 2 } } });
  expect(await observer.evaluate(() => window.qaExamChange.read())).toMatchObject({
    status: 'committed', value: {
      stamp: { revision: 2 }, data: { exams: [], goalMinutes: 555, theme: 'dark', sessions: [{ minutes: 60, subject: 'Fictional session' }] },
      receipts: [{ effect: 'edit-exam' }, { effect: 'delete-exam' }],
    },
  });
  for (const tab of [page, peer, writer, observer]) {
    expect(await tab.evaluate(() => ({
      primary: localStorage.getItem('tally.data'), recovery: localStorage.getItem('tally.recovery'),
      fallbackWrites: window.qaExamChange.fallbackWrites,
    }))).toEqual({ ...legacy, fallbackWrites: [] });
  }
});
