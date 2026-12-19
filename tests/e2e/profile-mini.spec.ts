import { expect, test, type Page } from '@playwright/test';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('FT-16 phone mini timer offers the waiting break and steps aside for editing', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await selectSample(page);
  await followTab(page, 'Focus');
  await page.getByText('Pomodoro', { exact: true }).click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await button(page, 'Start').click();
  await page.clock.setFixedTime(new Date(Date.now() + 31 * 60_000));
  await page.reload();
  await followTab(page, 'Dashboard');

  const mini = page.locator('aside.profile-mini');
  const startBreak = mini.getByRole('button', { name: 'Start break', exact: true });
  await expect(startBreak).toBeVisible();
  const miniBox = await mini.boundingBox();
  const dockBox = await page.locator('.dock').boundingBox();
  expect(miniBox).not.toBeNull();
  expect(dockBox).not.toBeNull();
  expect(miniBox!.y + miniBox!.height).toBeLessThanOrEqual(dockBox!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await button(page, 'Edit goal').click();
  const dialog = page.getByRole('dialog', { name: 'Edit weekly goal' });
  await dialog.getByLabel('Hours').focus();
  await expect(mini).toHaveAttribute('data-typing', 'true');
  await expect(mini).toBeHidden();
  await dialog.getByRole('button', { name: 'Cancel' }).focus();
  await expect(mini).not.toHaveAttribute('data-typing', 'true');
  await expect(mini).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(startBreak).toBeVisible();
  await startBreak.click();
  await expect(mini.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
});
