import { expect, test, type Page } from '@playwright/test';

const fixture = '/tests/qa/real-editor-authority-fixture.html';
const legacy = { primary: ' exact fictional legacy bytes ', recovery: ' exact fictional backup bytes ' };
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Add session' });
const names = ['Atomic draft one', 'Atomic draft two'];

async function fill(page: Page, i: number) {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  const form = dialog(page);
  await form.getByLabel('Subject').fill('  ' + names[i] + '  ');
  await form.getByLabel('Topic (optional)').fill('  Keep raw draft ' + i + '  ');
  await form.getByLabel('Minutes studied').fill('030');
  await form.getByRole('radio', { name: '4', exact: true }).check({ force: true });
  await expect(form.getByLabel('Study date')).toHaveValue('2026-12-19');
}

test('two real Add editors share one serialized writer; only the proven save closes', async ({ page, context }) => {
  let paired = false;
  let release: (() => void) | undefined;
  const firstAndSecond = new Promise<void>(resolve => { release = resolve; });
  const tokens: string[] = [];
  await context.exposeBinding('qaAtomicEditorBarrier', async (_source, token: string) => {
    tokens.push(token);
    if (paired) return;
    if (tokens.length === 2) { paired = true; release?.(); }
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([firstAndSecond, new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(() => reject(new Error('The other synthetic save did not arrive.')), 3500);
      })]);
    } finally { clearTimeout(timeout); }
  });
  await page.addInitScript(value => {
    localStorage.setItem('tally.data', value.primary);
    localStorage.setItem('tally.recovery', value.recovery);
  }, legacy);
  await page.goto(fixture + '?seed=fictional#/dashboard');
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  const peer = await context.newPage();
  await peer.goto(fixture + '#/dashboard');
  await Promise.all([fill(page, 0), fill(peer, 1)]);
  const tabs = [page, peer];
  const opened = await Promise.all(tabs.map(tab => tab.evaluate(() => window.qaAtomicEditor.opened)));
  expect(opened).toEqual(Array(2).fill({ profile: 'fictional-real-editor', epoch: 0, revision: 0 }));

  await Promise.all(tabs.map(tab => dialog(tab).getByRole('button', { name: 'Save session' }).click()));
  await expect.poll(async () => (await Promise.all(tabs.map(tab =>
    tab.evaluate(() => window.qaAtomicEditor.attempts[0]?.decision)))).sort()).toEqual(['committed', 'stale']);
  const attempts = await Promise.all(tabs.map(tab => tab.evaluate(() => window.qaAtomicEditor.attempts[0]!)));
  const win = attempts.findIndex(attempt => attempt.decision === 'committed');
  const lose = 1 - win;
  const winning = tabs[win]!;
  const losing = tabs[lose]!;
  await expect(dialog(winning)).toBeHidden();
  await expect(winning.getByText('Session saved · ' + names[win] + ' · 30 min', { exact: true })).toBeVisible();
  const losingDraft = dialog(losing);
  await expect(losingDraft.getByRole('alert')).toContainText('could not be saved');
  await expect(losingDraft.getByLabel('Subject')).toHaveValue('  ' + names[lose] + '  ');
  await expect(losingDraft.getByLabel('Topic (optional)')).toHaveValue('  Keep raw draft ' + lose + '  ');
  await expect(losingDraft.getByLabel('Minutes studied')).toHaveValue('030');
  await expect(losingDraft.getByRole('radio', { name: '4', exact: true })).toBeChecked();
  await expect(losing.getByText(/Session saved ·/)).toHaveCount(0);
  expect(new Set(tokens).size).toBe(2);

  const observer = await context.newPage();
  await observer.goto(fixture + '#/history');
  await expect(observer.getByRole('heading', { name: 'History', exact: true })).toBeVisible();
  await expect(observer.locator('.history-subject').getByText(names[win]!, { exact: true })).toBeVisible();
  await expect(observer.locator('.history-subject').getByText(names[lose]!, { exact: true })).toHaveCount(0);
  expect(await observer.evaluate(() => window.qaAtomicEditor.read())).toMatchObject({
    status: 'committed', value: {
      stamp: { epoch: 0, revision: 1 },
      data: { sessions: [{ subject: 'Fictional baseline' }, { id: attempts[win]!.proof.token, subject: names[win], minutes: 30 }] },
      receipts: [{ ...attempts[win]!.proof, after: { profile: 'fictional-real-editor', epoch: 0, revision: 1 } }],
    },
  });
  for (const [index, attempt] of attempts.entries()) {
    const receipt = await observer.evaluate(proof => window.qaAtomicEditor.readReceipt(proof), attempt.proof);
    expect(receipt).toEqual({ status: 'committed', value: index === win
      ? { ...attempt.proof, after: { profile: 'fictional-real-editor', epoch: 0, revision: 1 } } : null });
  }

  await losingDraft.getByRole('button', { name: 'Save session' }).click();
  await expect.poll(() => losing.evaluate(() => window.qaAtomicEditor.attempts.map(attempt => attempt.decision)))
    .toEqual(['stale', 'stale']);
  expect(new Set(tokens).size).toBe(3);
  await expect(losingDraft).toBeVisible();
  expect(await observer.evaluate(() => window.qaAtomicEditor.read())).toMatchObject({
    status: 'committed', value: { stamp: { revision: 1 }, receipts: [{ token: attempts[win]!.proof.token }] },
  });
  for (const tab of [...tabs, observer]) {
    expect(await tab.evaluate(() => ({
      primary: localStorage.getItem('tally.data'),
      recovery: localStorage.getItem('tally.recovery'),
      fallbackWrites: window.qaAtomicEditor.fallbackWrites,
    }))).toEqual({ ...legacy, fallbackWrites: [] });
  }
});
