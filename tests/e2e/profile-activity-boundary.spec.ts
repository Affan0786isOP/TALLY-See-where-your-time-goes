import type { Locator, Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

// Use UTC arithmetic only to enumerate calendar labels, independently of app date helpers.
function datesThrough(end: string, count: number) {
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(end) - (count - i - 1) * 86_400_000).toISOString().slice(0, 10));
}

async function historyTotals(page: Page) {
  const days = page.locator('.history-day');
  await expect(days).toHaveCount(3);
  const totals = await days.evaluateAll(groups => Object.fromEntries(groups.map(group => [
    group.querySelector('h2 time')!.getAttribute('datetime')!,
    group.querySelector('.history-total')!.textContent!.replace(/^Total\s*/, '').trim(),
  ])));
  expect(totals).toEqual({ '2026-12-18': '1 h', '2026-12-30': '1 h', '2026-12-31': '1 h 15 min' });
  return totals;
}

async function expectActivity(activity: Locator, end: string, totals: Record<string, string>) {
  const dates = datesThrough(end, 14);
  await expect(activity.locator(`time[datetime="${end}"]`)).toBeVisible();
  for (const [index, name] of ['Previous 7 days', 'Last 7 days'].entries()) {
    const week = activity.getByRole('region', { name, exact: true });
    const expected = dates.slice(index * 7, index * 7 + 7);
    expect(await week.locator('time').evaluateAll(times => times.map(time => time.getAttribute('datetime')))).toEqual(expected);
    await expect(week.locator('.daily-study-activity__time')).toHaveText(expected.map(date => totals[date] ?? 'No logs'));
  }
}

test('selected profile reconciles both daily windows and the 12-week report with History across local midnight', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-31T23:55:00+05:30') });
  await selectSample(page);
  await followTab(page, 'History');

  // Put a real log on the outgoing boundary and two sessions on the same local day.
  const motion = page.getByRole('listitem').filter({ has: page.getByText('Motion', { exact: true }) });
  await motion.getByRole('button', { name: /^Edit / }).click();
  const edit = page.getByRole('dialog', { name: 'Edit session' });
  await edit.getByLabel('Study date').fill('2026-12-18');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(edit).toBeHidden();
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const add = page.getByRole('dialog', { name: 'Add session' });
  await add.getByLabel('Subject', { exact: true }).fill('Maths');
  await add.getByLabel('Minutes studied').fill('15');
  await add.getByRole('radio', { name: '2', exact: true }).press('Space');
  await add.getByRole('button', { name: 'Save session' }).click();
  await expect(add).toBeHidden();
  const totals = await historyTotals(page);
  await expect(page.locator('.history-day h2').first()).toContainText('Today');

  await followTab(page, 'Dashboard');
  const activity = page.getByRole('region', { name: 'Daily study activity' });
  await activity.locator('summary').click();
  await expectActivity(activity, '2026-12-31', totals);
  await page.clock.fastForward(6 * 60_000);
  await expectActivity(activity, '2027-01-01', totals);

  await followTab(page, 'History');
  expect(await historyTotals(page)).toEqual(totals);
  await expect(page.locator('.history-day h2').filter({ hasText: 'Today' })).toHaveCount(0);

  await followTab(page, 'Study tools');
  await page.locator('summary').filter({ hasText: /^Study reports$/ }).click();
  await page.getByText('View daily study times', { exact: true }).click();
  const report = page.getByRole('table', { name: /Daily study times/ });
  const dates = datesThrough('2027-01-01', 84).reverse();
  expect(await report.locator('time').evaluateAll(times => times.map(time => time.getAttribute('datetime')))).toEqual(dates);
  await expect(report.getByRole('cell')).toHaveText(dates.map(date => totals[date] ?? 'No sessions'));
});
