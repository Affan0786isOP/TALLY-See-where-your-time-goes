import { historyH } from '../fixtures/history';
import { expect, SEED, test } from './fixtures';

test('Back cancels Clear and leaves stored sessions untouched', async ({ page }) => {
  await page.addInitScript(seed => localStorage.setItem('tally.data', JSON.stringify(seed)), { ...SEED, sessions: historyH });
  await page.goto('/#/history');
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  await page.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('main h1')).toBeFocused();
  await expect(page.locator('main h1')).toHaveText('History');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!).sessions)).toEqual(historyH);
});

test('Leaving History discards the pending filter sheet but keeps the applied search', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(seed => localStorage.setItem('tally.data', JSON.stringify(seed)), { ...SEED, sessions: historyH });
  await page.goto('/#/dashboard');
  await page.getByRole('navigation').getByRole('link', { name: 'History' }).click();
  await page.getByRole('searchbox').fill('Algebra');
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByRole('combobox', { name: 'Subject' }).selectOption({ label: 'Science' });
  await page.goBack();
  await expect(page.locator('main h1')).toHaveText('Dashboard');
  await page.goForward();
  await expect(page.getByRole('searchbox')).toHaveValue('Algebra');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.history-count')).toContainText('2 matches');
});

test('First save from empty History moves focus to search', async ({ page }) => {
  await page.goto('/#/history');
  await page.getByRole('button', { name: 'Add your first session' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Subject').fill('Maths');
  await form.getByLabel('Minutes studied').fill('45');
  await form.getByRole('radio', { name: '3', exact: true }).press('Space');
  await form.getByRole('button', { name: 'Save session' }).click();
  await expect(page.getByRole('searchbox')).toBeFocused();
});
