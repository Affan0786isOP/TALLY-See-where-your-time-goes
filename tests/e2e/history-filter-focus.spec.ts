import { historyH } from '../fixtures/history';
import { expect, SEED, test } from './fixtures';

const opener = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Filters', exact: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(value => localStorage.setItem('tally.data', value), JSON.stringify({ ...SEED, sessions: historyH }));
  await page.goto('/#/history');
});

test('closing phone Filters restores focus to its pointer-activated opener', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await opener(page).click();
  const dialog = page.getByRole('dialog', { name: 'Filters' });
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener(page)).toBeFocused();
});

test('rotation keeps keyboard position when inline or phone filter controls disappear', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const subject = page.getByRole('combobox', { name: 'Subject' });
  await subject.focus();
  await expect(subject).toBeFocused();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(opener(page)).toBeFocused();
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(subject).toBeFocused();
});
