import { expect, test, type Page } from '@playwright/test';

const fixture = '/tests/qa/exam-editor-authority-fixture.html';
const details = [
  { name: 'Fictional chemistry', subject: 'Chemistry', date: '2026-12-24' },
  { name: 'Fictional physics', subject: 'Physics', date: '2026-12-25' },
];
const legacy = { primary: ' unchanged fictional study ', recovery: ' unchanged fictional recovery ' };
const editor = (page: Page) => page.getByRole('dialog', { name: 'Add exam' });
const entry = (seed?: boolean) => fixture + (seed ? '?seed=fictional' : '') + '#/study-tools';

test('real Add exam forms: exactly one stable exam receipt, stale draft survives', async ({ page, context }) => {
  let release: () => void = () => undefined;
  const wait = new Promise<void>(resolve => { release = resolve; });
  const tokens: string[] = [];
  await context.exposeBinding('qaWaitForExamWriter', async (_source, token: string) => {
    tokens.push(token);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([wait, new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Exam fixture barrier expired.')), 8000);
      })]);
    } finally { clearTimeout(timer); }
  });
  await page.addInitScript(value => {
    localStorage.setItem('tally.data', value.primary);
    localStorage.setItem('tally.recovery', value.recovery);
  }, legacy);
  await page.goto(entry(true));
  await expect(page.getByRole('button', { name: 'Add exam', exact: true })).toBeVisible();
  const peer = await context.newPage();
  await peer.goto(entry());
  const tabs = [page, peer];
  await Promise.all(tabs.map(async (tab, i) => {
    const value = details[i]!;
    await tab.getByRole('button', { name: 'Add exam', exact: true }).click();
    await editor(tab).getByLabel('Exam name').fill('  ' + value.name + '  ');
    await editor(tab).getByLabel('Subject (optional)').fill('  ' + value.subject + '  ');
    await editor(tab).getByLabel('Exam date').fill(value.date);
  }));
  expect(await Promise.all(tabs.map(tab => tab.evaluate(() => window.qaExamEditor.opened?.revision)))).toEqual([0, 0]);

  await Promise.all(tabs.map(tab => editor(tab).getByRole('button', { name: 'Save exam' }).click()));
  await expect.poll(() => tokens.length).toBe(2);
  for (const tab of tabs) {
    await expect(editor(tab).locator('form')).toHaveAttribute('aria-busy', 'true');
    await expect(editor(tab).getByLabel('Exam name')).toHaveAttribute('readonly', '');
    await tab.keyboard.press('Escape');
    await expect(editor(tab)).toBeVisible();
    await expect(tab.getByText('Exam saved.', { exact: true })).toHaveCount(0);
  }
  release();

  await expect.poll(async () => (await Promise.all(tabs.map(tab =>
    tab.evaluate(() => window.qaExamEditor.attempts[0]?.decision)))).sort()).toEqual(['committed', 'stale']);
  const attempts = await Promise.all(tabs.map(tab => tab.evaluate(() => window.qaExamEditor.attempts[0]!)));
  const win = attempts.findIndex(attempt => attempt.decision === 'committed');
  const lose = 1 - win;
  await expect(editor(tabs[win]!)).toBeHidden();
  await expect(tabs[win]!.getByText('Exam saved.', { exact: true })).toBeVisible();
  const stale = editor(tabs[lose]!);
  await expect(stale.getByRole('alert')).toContainText('Your exam could not be saved');
  await expect(stale.getByLabel('Exam name')).toHaveValue('  ' + details[lose]!.name + '  ');
  await expect(stale.getByLabel('Subject (optional)')).toHaveValue('  ' + details[lose]!.subject + '  ');
  await expect(stale.getByLabel('Exam date')).toHaveValue(details[lose]!.date);
  await expect(tabs[lose]!.getByText('Exam saved.', { exact: true })).toHaveCount(0);
  await stale.getByRole('button', { name: 'Save exam' }).click();
  await expect.poll(() => tabs[lose]!.evaluate(() => window.qaExamEditor.attempts.map(a => a.decision)))
    .toEqual(['stale', 'stale']);

  const observer = await context.newPage();
  await observer.goto(entry());
  await expect(observer.getByText(details[win]!.name, { exact: true })).toBeVisible();
  await expect(observer.getByText(details[lose]!.name, { exact: true })).toHaveCount(0);
  expect(await observer.evaluate(() => window.qaExamEditor.read())).toMatchObject({
    status: 'committed', value: {
      stamp: { profile: 'fictional-exam-editor', epoch: 0, revision: 1 },
      data: { goalMinutes: 555, theme: 'dark', sessions: [{ minutes: 60, subject: 'Fictional session' }],
        exams: [{ id: '4eed5079-909d-402c-aaf4-4e29e44a216b', name: 'Fictional baseline exam' }, attempts[win]!.exam] },
      receipts: [{ ...attempts[win]!.proof, after: { profile: 'fictional-exam-editor', epoch: 0, revision: 1 } }],
    },
  });
  expect(await observer.evaluate(proof => window.qaExamEditor.readReceipt(proof), attempts[lose]!.proof))
    .toEqual({ status: 'committed', value: null });
  for (const tab of [...tabs, observer]) {
    expect(await tab.evaluate(() => ({
      primary: localStorage.getItem('tally.data'), recovery: localStorage.getItem('tally.recovery'),
      fallbackWrites: window.qaExamEditor.fallbackWrites,
    }))).toEqual({ ...legacy, fallbackWrites: [] });
  }
});
