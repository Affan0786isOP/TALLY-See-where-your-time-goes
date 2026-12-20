import { expect, test, type Page } from '@playwright/test';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const timer = (page: Page) => page.getByRole('timer', { name: 'Remaining time' });
const nextCycle = (page: Page) => page.getByRole('radio', { name: /^Next cycle/ });
const nextRound = (page: Page) => page.getByRole('radio', { name: /^Next round/ });

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await page.getByText('Pomodoro', { exact: true }).click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await page.clock.fastForward(2 * 60_000);
  await button(page, 'Quick settings').click();
  await page.getByLabel('Focus (minutes)').fill('45');
  await expect(nextCycle(page)).toBeChecked();
});

async function applyAndReload(page: Page) {
  await button(page, 'Apply').click();
  await expect(button(page, 'Apply')).toHaveCount(0);
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(timer(page)).toContainText(/2[23]:\d{2}\s*of 25:00/);
  await page.reload();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(page.getByText('Round 1 of 4', { exact: true })).toBeVisible();
  await expect(timer(page)).toContainText(/2[23]:\d{2}\s*of 25:00/);
}

async function startSecondRound(page: Page) {
  await page.clock.fastForward(24 * 60_000);
  await button(page, 'Start break').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(timer(page)).toContainText('of 05:00');
  await button(page, 'Skip break').click();
  await button(page, 'Start focus').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(page.getByText('Round 2 of 4', { exact: true })).toBeVisible();
}

test('AF-08 Next cycle keeps this cycle unchanged and survives reload and discard', async ({ page }) => {
  await applyAndReload(page);
  await startSecondRound(page);
  await expect(timer(page)).toContainText('of 25:00');
  await button(page, 'Discard timer').click();
  await button(page, 'Confirm discard').click();
  await expect(page.getByRole('radio', { name: 'Pomodoro' })).toBeEnabled();
  await page.getByText('Pomodoro', { exact: true }).click();
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect(page.getByText('Round 1 of 4', { exact: true })).toBeVisible();
  await expect(timer(page)).toContainText('of 45:00');
});

test('AF-08 Next round changes the next focus round after the original break', async ({ page }) => {
  await page.getByLabel('Short break (minutes)').fill('10');
  await nextRound(page).check();
  await applyAndReload(page);
  await startSecondRound(page);
  await expect(timer(page)).toContainText('of 45:00');
});

test('AF-08 a total excluding the next round disables the override with a reason', async ({ page }) => {
  await expect(nextRound(page)).toBeEnabled();
  await page.getByRole('textbox', { name: 'Rounds', exact: true }).fill('1');
  await expect(nextRound(page)).toBeDisabled();
  await expect(page.getByText('Enter at least 2 rounds to include the next focus round.')).toBeVisible();
  await expect(nextCycle(page)).toBeEnabled();
  await expect(nextCycle(page)).toBeChecked();
  await expect(button(page, 'Apply')).toBeEnabled();
});
