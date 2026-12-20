import type { Locator, Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

const saturday = new Date('2026-12-19T12:00:00+05:30');
const block = (timetable: Locator, date: string) =>
  timetable.getByRole('heading', { name: `Astronomy · ${date}`, exact: true }).locator('..');

async function openPlan(page: Page) {
  await followTab(page, 'Study tools');
  const plan = page.locator('details').filter({ has: page.locator('summary', { hasText: /^Study plan$/ }) });
  if (!(await plan.evaluate(node => (node as HTMLDetailsElement).open))) {
    await plan.locator('summary').first().click();
  }
  await expect(plan.getByRole('region', { name: 'Weekly timetable' })).toBeVisible();
  return plan;
}

async function expectUnchangedHistory(page: Page, original: string | null) {
  await followTab(page, 'History');
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(3);
  for (const topic of ['Algebra', 'Grammar', 'Motion']) {
    const row = rows.filter({ has: page.getByText(topic, { exact: true }) });
    await expect(row.getByText(/^(60 min|1 h)$/)).toBeVisible();
  }
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
}

test('a recurring timetable keeps one moved block and reports missed time without logging it', async ({ page }) => {
  await page.clock.setFixedTime(saturday);
  const original = await selectSample(page);
  const plan = await openPlan(page);
  const timetable = plan.getByRole('region', { name: 'Weekly timetable' });
  await timetable.getByLabel('Timetable subject').fill('Astronomy');
  await timetable.getByLabel('Weekday').selectOption({ label: 'Monday' });
  await timetable.getByLabel('Block minutes').fill('45');
  await timetable.getByRole('button', { name: 'Set weekly block', exact: true }).click();
  const originalBlock = block(timetable, '21 December 2026');
  await expect(originalBlock).toContainText('Scheduled · 0 min logged of 45 min planned');
  await expect(plan.getByRole('status')).toHaveText('Study plan saved.');

  await originalBlock.getByText(/^Change this block/).click();
  await originalBlock.getByLabel('Move to date').fill('2026-12-22');
  await originalBlock.getByRole('button', { name: 'Move full block', exact: true }).click();
  const moved = block(timetable, '22 December 2026');
  await expect(moved).toContainText('Moved from 21 December 2026');
  await expect(originalBlock).toHaveCount(0);
  await expect(plan.getByRole('status')).toHaveText('Study plan saved.');

  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+05:30'));
  await page.reload();
  const recovered = await openPlan(page);
  const recoveredTimetable = recovered.getByRole('region', { name: 'Weekly timetable' });
  const missed = block(recoveredTimetable, '22 December 2026');
  await expect(missed).toContainText('Missed target · 0 min logged of 45 min planned');
  await expect(missed).toContainText('Moved from 21 December 2026');
  await expect(block(recoveredTimetable, '28 December 2026'))
    .toContainText('Scheduled · 0 min logged of 45 min planned');

  await expectUnchangedHistory(page, original);
});

test('a manual review date persists when missed and can return to the suggested interval', async ({ page }) => {
  await page.clock.setFixedTime(saturday);
  const original = await selectSample(page);
  const science = (plan: Locator) => plan.getByRole('region', { name: 'Revision priorities' })
    .getByRole('heading', { name: 'Science', exact: true }).locator('..');
  const plan = await openPlan(page);
  const review = science(plan);
  await expect(review).toContainText('2 days overdue');
  await expect(review).toContainText('latest day confidence 1/5 · historical low 1/5');
  await expect(review).toContainText('Suggested interval of 1 day.');
  await review.getByText(/^Change review date/).click();
  await review.getByLabel('Review date').fill('2026-12-21');
  await review.getByRole('button', { name: 'Set date', exact: true }).click();
  await expect(review).toContainText('You set this review for 21 December 2026.');
  await expect(review.getByRole('button', { name: 'Log revision for Science' })).toHaveCount(0);
  await expect(plan.getByRole('status')).toHaveText('Study plan saved.');

  await page.clock.setFixedTime(new Date('2026-12-22T12:00:00+05:30'));
  await page.reload();
  const recovered = await openPlan(page);
  const missed = science(recovered);
  await expect(missed).toContainText('1 day overdue');
  await expect(missed).toContainText('You set this review for 21 December 2026.');
  await missed.getByText(/^Change review date/).click();
  await missed.getByRole('button', { name: 'Use suggested date', exact: true }).click();
  await expect(missed).toContainText('5 days overdue');
  await expect(missed).toContainText('Suggested interval of 1 day.');
  await expect(recovered.getByRole('status')).toHaveText('Study plan saved.');

  await page.reload();
  const reloaded = science(await openPlan(page));
  await expect(reloaded).toContainText('5 days overdue');
  await expect(reloaded.getByText('Suggested interval of 1 day.', { exact: true })).toBeVisible();
  await reloaded.getByRole('button', { name: 'Log revision for Science', exact: true }).click();
  const draft = page.getByRole('dialog', { name: 'Add session' });
  await expect(draft.getByLabel('Subject', { exact: true })).toHaveValue('Science');
  await expect(draft.getByLabel('Minutes studied')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(draft).toBeHidden();

  await expectUnchangedHistory(page, original);
});
