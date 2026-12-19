import { expect, test, type Page } from '@playwright/test';

const fixture = '/tests/qa/change-editor-authority-fixture.html';
const original = 'Fictional baseline';
const replacement = 'Same ID updated in a peer';
const id = 'f32b5969-cc1c-4896-9643-521958c7e86b';
const legacy = { primary: ' unchanged study sentinel ', recovery: ' unchanged backup sentinel ' };
const edit = (page: Page) => page.getByRole('dialog', { name: 'Edit session' });
const deletion = (page: Page) => page.getByRole('dialog', { name: 'Delete this session?' });
const enter = (page: Page, seed = false) => page.goto(fixture + (seed ? '?seed=fictional' : '') + '#/history');

async function startEdit(page: Page, subject: string) {
  await page.locator('[data-edit]').click();
  const form = edit(page);
  await form.getByLabel('Subject').fill(subject);
  return form;
}

async function startDelete(page: Page) {
  await page.locator('[data-more]').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete session', exact: true }).click();
  await expect(deletion(page)).toBeVisible();
  return deletion(page);
}

test('real History edit and delete refuse stale versions and retain the peer version', async ({ page, context }) => {
  await page.addInitScript(value => {
    localStorage.setItem('tally.data', value.primary);
    localStorage.setItem('tally.recovery', value.recovery);
  }, legacy);

  await enter(page, true);
  const staleDelete = await context.newPage();
  const writer = await context.newPage();
  await Promise.all([enter(staleDelete), enter(writer)]);
  const staleDraft = await startEdit(page, '  Retain this draft  ');
  await staleDraft.getByLabel('Topic (optional)').fill('  Keep these notes  ');
  await staleDraft.getByLabel('Minutes studied').fill('030');
  const confirmation = await startDelete(staleDelete);
  await expect(confirmation).toContainText(original);

  const peerEdit = await startEdit(writer, replacement);
  expect(await Promise.all([page, staleDelete, writer].map(tab => tab.evaluate(() =>
    window.qaChangeEditor.opened?.revision)))).toEqual([0, 0, 0]);
  await peerEdit.getByLabel('Minutes studied').fill('25');
  await peerEdit.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(peerEdit).toBeHidden();
  await expect(writer.getByText('Session updated · ' + replacement + ' · 25 min', { exact: true })).toBeVisible();

  await Promise.all([
    staleDraft.getByRole('button', { name: 'Save changes', exact: true }).click(),
    confirmation.getByRole('button', { name: 'Delete session', exact: true }).click(),
  ]);
  await expect(staleDraft.getByRole('alert')).toContainText('could not be saved');
  await expect(staleDraft.getByLabel('Subject')).toHaveValue('  Retain this draft  ');
  await expect(staleDraft.getByLabel('Topic (optional)')).toHaveValue('  Keep these notes  ');
  await expect(staleDraft.getByLabel('Minutes studied')).toHaveValue('030');
  await expect(confirmation.getByRole('alert')).toContainText('This deletion was not applied.');
  await expect(staleDelete.getByText(/Session deleted ·/)).toHaveCount(0);
  await expect(page.getByText(/Session updated ·/)).toHaveCount(0);
  expect(await Promise.all([page, staleDelete].map(tab => tab.evaluate(() =>
    window.qaChangeEditor.attempts.map(result => result.decision))))).toEqual([['stale'], ['stale']]);

  const observer = await context.newPage();
  await enter(observer);
  await expect(observer.locator('.history-subject').getByText(replacement, { exact: true })).toBeVisible();
  expect(await observer.evaluate(() => window.qaChangeEditor.read())).toMatchObject({
    status: 'committed', value: { stamp: { revision: 1 }, data: { sessions: [
      { id, createdAt: 1, subject: replacement, minutes: 25 },
    ] }, receipts: [{ effect: 'edit-session' }] },
  });
  for (const tab of [page, staleDelete, writer]) {
    const attempt = await tab.evaluate(() => window.qaChangeEditor.attempts[0]!);
    expect(await observer.evaluate(proof => window.qaChangeEditor.readReceipt(proof), attempt.proof))
      .toEqual({ status: 'committed', value: tab === writer
        ? { ...attempt.proof, after: { profile: 'fictional-change-editor', epoch: 0, revision: 1 } } : null });
  }

  const fresh = await startDelete(observer);
  await expect(fresh).toContainText(replacement);
  await fresh.getByRole('button', { name: 'Delete session', exact: true }).click();
  await expect(fresh).toBeHidden();
  await expect(observer.getByText('Session deleted · ' + replacement + ' · 25 min', { exact: true })).toBeVisible();
  const deleted = await observer.evaluate(() => window.qaChangeEditor.attempts[0]!);
  expect(await observer.evaluate(proof => window.qaChangeEditor.readReceipt(proof), deleted.proof))
    .toEqual({ status: 'committed', value: { ...deleted.proof, after: { profile: 'fictional-change-editor', epoch: 0, revision: 2 } } });
  expect(await observer.evaluate(() => window.qaChangeEditor.read())).toMatchObject({
    status: 'committed', value: {
      stamp: { revision: 2 }, data: { sessions: [] },
      receipts: [{ effect: 'edit-session' }, { effect: 'delete-session' }],
    },
  });

  for (const tab of [page, staleDelete, writer, observer]) {
    expect(await tab.evaluate(() => ({
      primary: localStorage.getItem('tally.data'), recovery: localStorage.getItem('tally.recovery'),
      fallbackWrites: window.qaChangeEditor.fallbackWrites,
    }))).toEqual({ ...legacy, fallbackWrites: [] });
  }
});
