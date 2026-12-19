import type { Page } from '@playwright/test';
import { expect, SEED, test } from './fixtures';

const WHOLE_MINUTES = 'Choose a goal that equals a whole number of minutes.';

async function openGoal(page: Page) {
  const before = JSON.stringify({ ...SEED, goalMinutes: 600 });
  await page.addInitScript(raw => localStorage.setItem('tally.data', raw), before);
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: 'Edit goal' }).click();
  return { dialog: page.getByRole('dialog', { name: 'Edit weekly goal' }), before };
}

test('fractional Minutes receives its accessible error before focus moves and saves only after correction', async ({ page }) => {
  const { dialog, before } = await openGoal(page);
  const minutes = dialog.getByLabel('Minutes', { exact: true });
  const hours = dialog.getByLabel('Hours', { exact: true });
  await hours.fill('5');
  await minutes.fill('1.5');
  await minutes.evaluate((field) => {
    field.addEventListener('focus', () => {
      const id = field.getAttribute('aria-describedby');
      field.dataset.focusDescription = id ? document.getElementById(id)?.textContent ?? '' : '';
    });
  });
  await dialog.getByRole('button', { name: 'Save goal' }).click();

  await expect(minutes).toBeFocused();
  await expect(minutes).toHaveAttribute('aria-invalid', 'true');
  await expect(minutes).toHaveAccessibleDescription(WHOLE_MINUTES);
  await expect(minutes).toHaveAttribute('data-focus-description', WHOLE_MINUTES);
  await expect(hours).not.toHaveAttribute('aria-invalid', 'true');
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(before);

  await minutes.fill('15');
  await expect(minutes).not.toHaveAttribute('aria-invalid', 'true');
  await expect(hours).toHaveValue('5');
  await dialog.getByRole('button', { name: 'Save goal' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Weekly goal saved · 5 h 15 min');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!).goalMinutes)).toBe(315);
});

test('fractional Hours keeps its own accessible error and does not write a goal', async ({ page }) => {
  const { dialog, before } = await openGoal(page);
  const hours = dialog.getByLabel('Hours', { exact: true });
  const minutes = dialog.getByLabel('Minutes', { exact: true });
  await hours.fill('5.01');
  await dialog.getByRole('button', { name: 'Save goal' }).click();
  await expect(hours).toBeFocused();
  await expect(hours).toHaveAttribute('aria-invalid', 'true');
  await expect(hours).toHaveAccessibleDescription(WHOLE_MINUTES);
  await expect(minutes).not.toHaveAttribute('aria-invalid', 'true');
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(before);
});
