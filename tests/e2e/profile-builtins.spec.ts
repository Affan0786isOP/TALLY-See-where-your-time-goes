import { expect, test, type Page } from '@playwright/test';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('pinned Classic prepares a Pomodoro without starting it and stays available after unpinning', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await page.getByText('Pomodoro', { exact: true }).click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await expect(button(page, 'Manual')).toBeVisible();
  await button(page, 'Presets').click();
  await button(page, 'Pin Classic').click();
  await expect(button(page, 'Unpin Classic')).toBeVisible();

  await page.reload();
  await button(page, 'Classic').click();
  await expect(button(page, 'Manual')).toBeVisible();
  await expect(button(page, 'Start')).toBeEnabled();
  await expect(button(page, 'Pause')).toHaveCount(0);
  await expect(page.getByRole('timer', { name: 'Remaining time' })).toContainText('25:00');
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(page.getByText('Round 1 of 4', { exact: true })).toBeVisible();
  await expect(page.getByRole('timer', { name: 'Remaining time' })).toContainText('of 25:00');
  await button(page, 'Quick settings').click();
  await expect(page.getByLabel('Focus (minutes)')).toHaveValue('25');
  await expect(page.getByLabel('Short break (minutes)')).toHaveValue('5');
  await expect(page.getByLabel('Long break (minutes)')).toHaveValue('15');
  await expect(page.getByRole('textbox', { name: 'Rounds', exact: true })).toHaveValue('4');

  await page.reload();
  await button(page, 'Discard timer').click();
  await button(page, 'Confirm discard').click();
  await button(page, 'Classic').click();
  await button(page, 'Presets').click();
  await button(page, 'Unpin Classic').click();
  await expect(button(page, 'Pin Classic')).toBeVisible();
  await expect(button(page, 'Classic')).toHaveCount(0);
  await expect(button(page, 'Classic · 25 min focus')).toBeEnabled();
});
