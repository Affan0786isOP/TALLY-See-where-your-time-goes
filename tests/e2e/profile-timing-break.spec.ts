import { expect, test, type Page } from '@playwright/test';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const timer = (page: Page) => page.getByRole('timer', { name: 'Remaining time' });
const nextRound = (page: Page) => page.getByRole('radio', { name: /^Next round/ });

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await page.getByText('Pomodoro', { exact: true }).click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await expect(button(page, 'Manual')).toBeVisible();
});

test('AF-08 a paused edit survives reload while waiting for the short break', async ({ page }) => {
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await page.clock.fastForward(2 * 60_000);
  await button(page, 'Pause').click();
  await expect(button(page, 'Resume')).toBeEnabled();
  const paused = await timer(page).textContent();
  await button(page, 'Quick settings').click();
  await page.getByLabel('Focus (minutes)').fill('45');
  await nextRound(page).check();
  await button(page, 'Apply').click();
  await expect(button(page, 'Resume')).toBeEnabled();
  await expect(page.getByText('Round 1 of 4', { exact: true })).toBeVisible();
  expect(await timer(page).textContent()).toBe(paused);
  await button(page, 'Resume').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await page.clock.fastForward(24 * 60_000);
  await expect(button(page, 'Start break')).toBeEnabled();
  await page.reload();
  await expect(button(page, 'Start break')).toBeEnabled();
  await expect(page.getByText('Round 1 of 4', { exact: true })).toBeVisible();
  await button(page, 'Start break').click();
  await expect(page.getByText('Short break', { exact: true })).toBeVisible();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(timer(page)).toContainText('of 05:00');
  await page.clock.fastForward(6 * 60_000);
  await button(page, 'Start focus').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(page.getByText('Round 2 of 4', { exact: true })).toBeVisible();
  await expect(timer(page)).toContainText('of 45:00');
});

test('AF-08 the final focus round explains why only Next cycle is available', async ({ page }) => {
  await button(page, 'Quick settings').click();
  await page.getByRole('textbox', { name: 'Rounds', exact: true }).fill('1');
  await button(page, 'Apply').click();
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(page.getByText('Round 1 of 1', { exact: true })).toBeVisible();
  await button(page, 'Quick settings').click();
  await page.getByLabel('Focus (minutes)').fill('45');
  await expect(nextRound(page)).toBeDisabled();
  await expect(nextRound(page)).toHaveAccessibleDescription('No focus round remains in this cycle.');
  await expect(page.getByText('No focus round remains in this cycle.', { exact: true })).toBeVisible();
  const nextCycle = page.getByRole('radio', { name: /^Next cycle/ });
  await expect(nextCycle).toBeEnabled();
  await expect(nextCycle).toBeChecked();
  await expect(button(page, 'Apply')).toBeEnabled();
});
