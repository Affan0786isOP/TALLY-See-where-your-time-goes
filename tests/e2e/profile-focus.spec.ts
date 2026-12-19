import { expect, test, type Page } from '@playwright/test';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('Focus survives navigation and saves a reviewed countdown only after confirmation', async ({ page }) => {
  const raw = await selectSample(page);
  await followTab(page, 'Focus');
  await page.getByLabel('Duration (minutes)').fill('1');
  await button(page, 'Start').click();
  await button(page, 'Pause').click();
  await expect(button(page, 'Resume')).toBeVisible();
  await page.reload();
  await button(page, 'Resume').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await followTab(page, 'History');
  await expect(page.getByRole('complementary', { name: 'Focus timer' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
  await page.clock.setFixedTime(new Date(Date.now() + 75000));
  await page.reload();
  await page.getByRole('link', { name: /Review Focus/ }).click();
  await button(page, 'Review').click();
  await page.getByLabel('Subject', { exact: true }).fill('Fictional optics');
  await page.getByRole('radio', { name: '4', exact: true }).check();
  await button(page, 'Review changes').click();
  await expect(button(page, 'Save to History')).toBeVisible();
  await page.reload();
  await button(page, 'Review').click();
  await expect(page.getByText('Fictional optics')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await button(page, 'Edit again').click();
  await expect(page.getByLabel('Subject', { exact: true })).toHaveValue('Fictional optics');
  await expect(page.getByRole('radio', { name: '4', exact: true })).toBeChecked();
  await button(page, 'Review changes').click();
  await button(page, 'Save to History').click();
  await expect(page.getByText('Saved to History.').first()).toBeVisible();
  await followTab(page, 'History');
  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: 'Fictional optics' })).toHaveCount(1);
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(4);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(raw);
});

test('a stopwatch can finish without automatic credit and a short review can be discarded', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await page.getByText('Stopwatch', { exact: true }).click();
  await button(page, 'Start').click();
  await button(page, 'Finish').click();
  await button(page, 'Review').click();
  await expect(page.getByRole('heading', { name: 'Review focus session' })).toBeVisible();
  await expect(button(page, 'Save to History')).toHaveCount(0);
  await button(page, 'Discard timer').click();
  await button(page, 'Confirm discard').click();
  await expect(button(page, 'Start')).toBeVisible();
  await followTab(page, 'History');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
});

test('manual Pomodoro waits at the break after an overdue first round', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await page.getByText('Pomodoro', { exact: true }).click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await expect(button(page, 'Manual')).toBeVisible();
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await page.clock.setFixedTime(new Date(Date.now() + 31 * 60000));
  await page.reload();
  await button(page, 'Start break').click();
  await button(page, 'Skip break').click();
  await expect(button(page, 'Start focus')).toBeVisible();
  await button(page, 'Finish').click();
  await button(page, 'Review').click();
  await expect(page.getByText(/1500 sec .*25 min proposed/)).toBeVisible();
});
