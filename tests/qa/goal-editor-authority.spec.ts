import { expect, test, type Page } from '@playwright/test';

const fixture = '/tests/qa/goal-editor-authority-fixture.html';
const values = ['12', '14'];
const legacy = { primary: ' fictional existing primary untouched ', recovery: ' fictional recovery untouched ' };
const editor = (page: Page) => page.getByRole('dialog', { name: 'Edit weekly goal' });
const entry = (seed?: boolean) => fixture + (seed ? '?seed=fictional' : '') + '#/dashboard';

test('two real Goal editors: one exact durable save, one stale draft retained', async ({ page, context }) => {
  let release: () => void = () => undefined;
  const wait = new Promise<void>(resolve => { release = resolve; });
  const tokens: string[] = [];
  await context.exposeBinding('qaWaitForGoalWriter', async (_source, token: string) => {
    tokens.push(token);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([wait, new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Goal fixture barrier expired.')), 8000);
      })]);
    } finally { clearTimeout(timer); }
  });
  await page.addInitScript(value => {
    localStorage.setItem('tally.data', value.primary);
    localStorage.setItem('tally.recovery', value.recovery);
  }, legacy);
  await page.goto(entry(true));
  const peer = await context.newPage();
  await peer.goto(entry());
  const tabs = [page, peer];
  await Promise.all(tabs.map(async (tab, i) => {
    await tab.getByRole('button', { name: 'Edit goal', exact: true }).click();
    await editor(tab).getByLabel('Hours').fill(values[i]!);
    await editor(tab).getByLabel('Minutes').fill('05');
  }));
  expect(await Promise.all(tabs.map(tab => tab.evaluate(() => window.qaGoalEditor.opened?.revision)))).toEqual([0, 0]);

  await Promise.all(tabs.map(tab => editor(tab).getByRole('button', { name: 'Save goal' }).click()));
  // Before either transaction, both real forms retain their drafts and announce no success.
  await expect.poll(() => tokens.length).toBe(2);
  for (const tab of tabs) {
    await expect(editor(tab).locator('form')).toHaveAttribute('aria-busy', 'true');
    await expect(editor(tab).getByLabel('Hours')).toHaveAttribute('readonly', '');
    await tab.keyboard.press('Escape');
    await expect(editor(tab)).toBeVisible();
    await expect(tab.getByText(/Weekly goal saved ·/)).toHaveCount(0);
  }
  release();

  await expect.poll(async () => (await Promise.all(tabs.map(tab =>
    tab.evaluate(() => window.qaGoalEditor.attempts[0]?.decision)))).sort()).toEqual(['committed', 'stale']);
  const attempts = await Promise.all(tabs.map(tab => tab.evaluate(() => window.qaGoalEditor.attempts[0]!)));
  const win = attempts.findIndex(attempt => attempt.decision === 'committed');
  const lose = 1 - win;
  await expect(editor(tabs[win]!)).toBeHidden();
  await expect(tabs[win]!.getByText('Weekly goal saved · ' + values[win] + ' h 5 min', { exact: true })).toBeVisible();
  const stale = editor(tabs[lose]!);
  await expect(stale.getByRole('alert')).toContainText('Your goal could not be saved');
  await expect(stale.getByLabel('Hours')).toHaveValue(values[lose]!);
  await expect(stale.getByLabel('Minutes')).toHaveValue('05');
  await expect(tabs[lose]!.getByText(/Weekly goal saved ·/)).toHaveCount(0);
  await stale.getByRole('button', { name: 'Save goal' }).click();
  await expect.poll(() => tabs[lose]!.evaluate(() => window.qaGoalEditor.attempts.map(a => a.decision)))
    .toEqual(['stale', 'stale']);

  const observer = await context.newPage();
  await observer.goto(entry());
  await expect(observer.getByRole('progressbar', { name: 'Weekly goal progress' }))
    .toHaveAttribute('aria-valuemax', String(attempts[win]!.minutes));
  expect(await observer.evaluate(() => window.qaGoalEditor.read())).toMatchObject({
    status: 'committed', value: {
      stamp: { profile: 'fictional-goal-editor', epoch: 0, revision: 1 },
      data: { goalMinutes: attempts[win]!.minutes, theme: 'light',
        sessions: [{ id: 'f32b5969-cc1c-4896-9643-521958c7e86b', minutes: 60, subject: 'Fictional session' }],
        exams: [{ id: '4eed5079-909d-402c-aaf4-4e29e44a216b', name: 'Synthetic exam' }] },
      receipts: [{ ...attempts[win]!.proof, after: { profile: 'fictional-goal-editor', epoch: 0, revision: 1 } }],
    },
  });
  expect(await observer.evaluate(proof => window.qaGoalEditor.readReceipt(proof), attempts[lose]!.proof))
    .toEqual({ status: 'committed', value: null });
  for (const tab of [...tabs, observer]) {
    expect(await tab.evaluate(() => ({
      primary: localStorage.getItem('tally.data'), recovery: localStorage.getItem('tally.recovery'),
      fallbackWrites: window.qaGoalEditor.fallbackWrites,
    }))).toEqual({ ...legacy, fallbackWrites: [] });
  }
});
