import type { Page } from '@playwright/test';
import { historyH, sampleS } from '../fixtures/history';
import { expect, observeErrors, SEED, test, followTab } from './fixtures';

async function start(page: Page, sessions: typeof historyH) {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.addInitScript(data => {
    if (localStorage.getItem('tally.data') === null) localStorage.setItem('tally.data', data);
  }, JSON.stringify({ ...SEED, sessions }));
  await page.goto('/#/history');
}

async function navigate(page: Page, name: 'Dashboard' | 'History') {
  await followTab(page, name);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

const bars = (page: Page) => page.locator('main details.subject-row > summary');

test('discarding a History edit on navigation leaves Dashboard Add session blank', async ({ page }) => {
  await start(page, sampleS);
  await page.getByRole('button', { name: /^Edit Maths/ }).click();
  await page.getByRole('dialog').getByLabel('Minutes studied').fill('90');
  await page.evaluate(() => { location.hash = '#/dashboard'; });
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Add session' }).getByLabel('Subject')).toHaveValue('');
});

test('DT-01/02: midnight drops the oldest session from the week but keeps its confidence', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-16T23:59:00+05:30') });
  const sessions = [{ ...historyH[0]!, studyDate: '2026-12-10', confidence: 1 }];
  await page.addInitScript(data => localStorage.setItem('tally.data', JSON.stringify(data)), { ...SEED, sessions });
  await page.goto('/#/dashboard');
  const progress = page.getByRole('progressbar');
  await expect(progress).toHaveAttribute('aria-valuenow', '60');
  await expect(bars(page)).toHaveCount(1);
  await page.clock.fastForward(120_000);
  await expect(progress).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByText('11–17 Dec 2026 · Last 7 days')).toBeVisible();
  await expect(bars(page)).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Weakest subject' })).toContainText(/Maths.*1\/5 on 10 Dec 2026/);
});

for (const [id, today, date, range] of [
  ['DT-03', '2027-01-03', '2026-12-28', '28 Dec 2026–3 Jan 2027'],
  ['DT-04', '2028-03-01', '2028-02-29', '24 Feb–1 Mar 2028'],
] as const) {
  test(`${id}: the chart includes ${date} in the displayed seven-day range`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(today + 'T12:00:00+05:30'));
    const sessions = [{ ...historyH[0]!, studyDate: date, createdAt: Date.parse(date + 'T10:00:00+05:30') }];
    await page.addInitScript(data => localStorage.setItem('tally.data', JSON.stringify(data)), { ...SEED, sessions });
    await page.goto('/#/dashboard');
    await expect(page.getByText(range + ' · Last 7 days')).toBeVisible();
    await bars(page).focus();
    await page.keyboard.press('Enter');
    const days = page.locator('details[open] li');
    await expect(days).toHaveCount(7);
    await expect(days.filter({ hasText: '1 h' })).toContainText(id === 'DT-03' ? '28 Dec' : '29 Feb');
  });
}

async function deleteScience(page: Page) {
  await page.getByRole('button', { name: /^More actions for Science/ }).click();
  await page.getByRole('button', { name: 'Delete session' }).click();
  await page.getByRole('dialog', { name: 'Delete this session?' }).getByRole('button', { name: 'Delete session' }).click();
}

for (const action of ['edit', 'delete'] as const) {
  test(`F5-${action === 'edit' ? '21' : '22'}: ${action} immediately changes the lowest confidence subject`, async ({ page }) => {
    const today = historyH[0]!;
    await start(page, [
      { ...today, confidence: 2 },
      { ...historyH[2]!, studyDate: today.studyDate, confidence: 1 },
    ]);
    await navigate(page, 'Dashboard');
    const lowest = page.getByRole('region', { name: 'Weakest subject' });
    await expect(lowest).toContainText(/Science.*1\/5/);
    await navigate(page, 'History');
    if (action === 'edit') {
      await page.getByRole('button', { name: /^Edit Science/ }).click();
      const dialog = page.getByRole('dialog', { name: 'Edit session' });
      await dialog.getByRole('radio', { name: '4', exact: true }).check({ force: true });
      await dialog.getByRole('button', { name: 'Save changes' }).click();
    } else {
      await deleteScience(page);
    }
    await navigate(page, 'Dashboard');
    await expect(lowest).toContainText(/Maths.*2\/5/);
    await expect(lowest).not.toContainText('Science');
  });
}

test('F1-24: the full 60-character subject and duration fit the chart', async ({ page }) => {
  const subject = 'abcdefghij'.repeat(6);
  await start(page, [{ ...historyH[2]!, subject }]);
  await navigate(page, 'Dashboard');
  const row = bars(page);
  await expect(row).toContainText(subject);
  await expect(row).toContainText('45 min');
  for (const label of [row.getByText(subject), row.getByText('45 min')]) {
    await expect(label).toBeVisible();
    expect(await label.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

async function editGoal(page: Page, hours: string) {
  await page.getByRole('button', { name: 'Edit goal' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit weekly goal' });
  await dialog.getByLabel('Hours').fill(hours);
  return dialog;
}

test('a saved goal survives a History edit and a full reload without losing other sessions', async ({ page }) => {
  await start(page, sampleS);
  await navigate(page, 'Dashboard');
  const dialog = await editGoal(page, '7.5');
  await dialog.getByRole('button', { name: 'Save goal' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '40% · 3 h of 7 h 30 min');
  await navigate(page, 'History');
  await editMaths(page);
  await navigate(page, 'Dashboard');
  await page.reload();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '46% · 3 h 30 min of 7 h 30 min');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!));
  expect(saved.goalMinutes).toBe(450);
  expect(saved.sessions).toEqual([{ ...sampleS[0], minutes: 90 }, ...sampleS.slice(1)]);
});

test('a stale goal draft cannot overwrite a newer save from another tab', async ({ page, context, problems }) => {
  await start(page, sampleS);
  await navigate(page, 'Dashboard');
  const draft = await editGoal(page, '5');
  const other = await context.newPage();
  await observeErrors(other, problems);
  await other.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await other.goto('/#/dashboard');
  const newer = await editGoal(other, '6');
  await newer.getByRole('button', { name: 'Save goal' }).click();
  await expect(newer).toBeHidden();
  await other.close();
  await page.bringToFront();
  await draft.getByRole('button', { name: 'Save goal' }).click();
  await expect(draft.getByRole('alert')).toContainText('could not be saved');
  await expect(draft.getByLabel('Hours')).toHaveValue('5');
  await page.reload();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '50% · 3 h of 6 h');
});

async function mathsOnly(page: Page, combined = false) {
  if (combined) await page.getByRole('searchbox').fill('Algebra');
  const phone = page.viewportSize()!.width < 768;
  if (phone) await page.getByRole('button', { name: /^Filters/ }).click();
  const scope = page.getByRole(phone ? 'dialog' : 'search');
  await scope.getByRole('combobox', { name: 'Subject' }).selectOption({ label: 'Maths' });
  if (combined) {
    await scope.getByLabel('From', { exact: true }).fill('2026-12-10');
    await scope.getByLabel('To', { exact: true }).fill('2026-12-16');
  }
  if (phone) await scope.getByRole('button', { name: 'Show results' }).click();
}

async function editMaths(page: Page, moveToScience = false) {
  await page.getByRole('button', { name: /^Edit Maths/ }).first().click();
  const form = page.getByRole('dialog', { name: 'Edit session' });
  if (moveToScience) await form.getByLabel('Subject').fill('Science');
  await form.getByLabel('Minutes studied').fill('90');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(form).toBeHidden();
}

test('F4-05/06: combined History filters and Clear all leave the dashboard unchanged', async ({ page }) => {
  await start(page, historyH);
  await navigate(page, 'Dashboard');
  const main = page.getByRole('main');
  await expect(main.getByRole('progressbar')).toBeVisible();
  await expect(main).toContainText('2 h 15 min');
  await expect(bars(page)).toHaveText([/Maths.*1 h 30 min/, /Science.*45 min/]);
  const baseline = await main.innerText();
  await navigate(page, 'History');
  await mathsOnly(page, true);
  for (const count of [1, 4]) {
    if (count === 4) await page.getByRole('button', { name: 'Clear all' }).click();
    await expect(main.getByRole('listitem')).toHaveCount(count);
    await navigate(page, 'Dashboard');
    await expect(main).toHaveText(baseline, { useInnerText: true });
    await navigate(page, 'History');
  }
});

test('F4-13/14: moving Maths to Science updates both totals even while Science is hidden', async ({ page }) => {
  await start(page, historyH);
  await mathsOnly(page);
  await editMaths(page, true);
  const main = page.getByRole('main');
  for (const count of [2, 4]) {
    if (count === 4) await page.getByRole('button', { name: 'Clear all' }).click();
    await expect(main.getByRole('listitem')).toHaveCount(count);
    await navigate(page, 'Dashboard');
    await expect(main).toContainText('2 h 45 min');
    await expect(bars(page)).toHaveText([/Science.*2 h 15 min/, /Maths.*30 min/]);
    await navigate(page, 'History');
  }
});

test('F3-13: editing sample Maths updates progress and shortfall', async ({ page }) => {
  await start(page, sampleS);
  await editMaths(page);
  await navigate(page, 'Dashboard');
  const main = page.getByRole('main');
  await expect(main).toContainText('3 h 30 min');
  await expect(main).toContainText('35%');
  await expect(main).toContainText('6 h 30 min');
});

test('F3-15: deleting Science removes its bar and recalculates the week', async ({ page }) => {
  await start(page, sampleS);
  await deleteScience(page);
  await navigate(page, 'Dashboard');
  const main = page.getByRole('main');
  await expect(main).toContainText('20%');
  await expect(bars(page)).toHaveText([/English.*1 h/, /Maths.*1 h/]);
  await expect(main.getByRole('region', { name: 'Time to revise' })).toHaveCount(0);
  for (const name of [/By subject/, 'Weakest subject']) {
    await expect(main.getByRole('region', { name })).not.toContainText('Science');
  }
});

test('F5-33: deleting the latest spelling updates both the chart and subject filter', async ({ page, isMobile }) => {
  await start(page, [historyH[0]!, { ...historyH[1]!, subject: 'maths' }]);
  await navigate(page, 'Dashboard');
  await expect(bars(page)).toHaveText([/Maths.*1 h 30 min/]);
  await navigate(page, 'History');
  await mathsOnly(page);
  await page.getByRole('button', { name: /^More actions for Maths/ }).click();
  await page.getByRole('button', { name: 'Delete session' }).click();
  await page.getByRole('dialog', { name: 'Delete this session?' }).getByRole('button', { name: 'Delete session' }).click();
  if (isMobile) await page.getByRole('button', { name: /^Filters/ }).click();
  await expect(page.getByRole('combobox', { name: 'Subject' })).toHaveValue('maths');
  if (isMobile) await page.getByRole('button', { name: 'Cancel' }).click();
  await navigate(page, 'Dashboard');
  await expect(bars(page)).toHaveText([/maths.*30 min/]);
});

test('SEC-03: the filter and chart render markup in a subject as plain text', async ({ page, isMobile }) => {
  const subject = '<b>Maths</b>';
  await start(page, [{ ...historyH[2]!, subject }]);
  if (isMobile) await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByRole('combobox', { name: 'Subject' }).selectOption({ label: subject });
  if (isMobile) await page.getByRole('button', { name: 'Show results' }).click();
  await expect(page.getByRole('listitem')).toContainText(subject);
  await navigate(page, 'Dashboard');
  await expect(bars(page)).toContainText(subject);
  await expect(bars(page).locator('b')).toHaveCount(0);
});
