import type { Page } from '@playwright/test';
import { historyH } from '../fixtures/history';
import { expect, SEED, test } from './fixtures';

async function filterMaths(page: Page, sessions: typeof historyH, phone: boolean) {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.addInitScript(data => {
    if (localStorage.getItem('tally.data') === null) localStorage.setItem('tally.data', data);
  }, JSON.stringify({ ...SEED, sessions }));
  await page.goto('/#/history');
  if (phone) await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByRole('combobox', { name: 'Subject' }).selectOption({ label: 'Maths' });
  if (phone) await page.getByRole('button', { name: /^Show results/ }).click();
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(sessions.filter(s => s.subject === 'Maths').length);
  await expect(rows.filter({ hasText: 'Science' })).toHaveCount(0);
  return rows;
}

async function addSession(page: Page) {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  return page.getByRole('dialog', { name: 'Add session' });
}

test('NAV-02: cancelling entry preserves the three filtered Maths rows', async ({ page, isMobile }) => {
  await filterMaths(page, historyH, isMobile);
  const form = await addSession(page);
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toBeHidden();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText([
    /Maths.*Algebra.*60 min/, /Maths.*Geometry.*30 min/, /Maths.*Algebra.*20 min/,
  ]);
});

test('V-05: hidden Science minutes still exhaust today’s capacity', async ({ page, isMobile }) => {
  const sessions = [historyH[1]!, { ...historyH[0]!, subject: 'Science', minutes: 1440 }];
  await filterMaths(page, sessions, isMobile);
  const form = await addSession(page);
  await form.getByLabel('Subject').fill('Maths');
  await form.getByLabel('Minutes studied').fill('1');
  await form.getByRole('radio', { name: '3', exact: true }).check({ force: true });
  await form.getByRole('button', { name: 'Save session' }).click();
  await expect(form.getByText(/No minutes remain on this date\./)).toBeVisible();
  await expect(form.getByLabel('Minutes studied')).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!).sessions)).toEqual(sessions);
});

test('4.4 A: deletion counts hidden minutes but focuses the next visible session', async ({ page, isMobile }) => {
  const maths = historyH[0]!;
  const hidden = { ...historyH[2]!, studyDate: maths.studyDate, createdAt: maths.createdAt - 1000 };
  const next = historyH[1]!;
  const rows = await filterMaths(page, [maths, hidden, next], isMobile);
  await rows.first().getByRole('button', { name: /More actions/ }).click();
  await page.getByRole('button', { name: 'Delete session' }).click();
  const confirmation = page.getByRole('dialog', { name: 'Delete this session?' });
  await expect(confirmation).toContainText('1 h 45 min before, 45 min after');
  await confirmation.getByRole('button', { name: 'Delete session' }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Geometry');
  await expect(rows.getByRole('button', { name: /^Edit / })).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!).sessions)).toEqual([hidden, next]);
});

test('editing the last match keeps the filter and returns focus to History search', async ({ page, isMobile }) => {
  const maths = historyH[0]!;
  const science = historyH[2]!;
  const rows = await filterMaths(page, [maths, science], isMobile);
  await rows.getByRole('button', { name: /^Edit / }).click();
  const form = page.getByRole('dialog', { name: 'Edit session' });
  await form.getByLabel('Subject').fill('Science');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(form).toBeHidden();
  await expect(rows).toHaveCount(0);
  await expect(page.getByText('No matching sessions. Try another subject or date range.')).toBeVisible();
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(rows).toHaveText([/Science.*Algebra.*60 min/, /Science.*Motion.*45 min/]);
});
