import AxeBuilder from '@axe-core/playwright';
import { expect, followTab, test } from './fixtures';

test('walkthrough and FAQ work from each study page without changing records', async ({ page }) => {
  await page.goto('/#/dashboard');
  const initial = await page.evaluate(() => localStorage.getItem('tally.data'));
  for (const tab of ['Dashboard', 'History', 'Study tools'] as const) {
    if (tab !== 'Dashboard') await followTab(page, tab);
    const trigger = page.getByText('Help and walkthrough', { exact: true });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Help & onboarding', level: 2 })).toBeVisible();
    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByText('Step 2 of 5', { exact: true })).toBeVisible();
    await page.getByLabel('Search help topics').fill('CSV');
    await expect(page.locator('.help-faq-item').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (tab === 'Dashboard') {
      const result = await new AxeBuilder({ page }).include('.help-page')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(result.violations).toEqual([]);
    }
  }
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(initial);
});

test('failure to load help leaves study navigation usable', async ({ page }) => {
  await page.route('**/assets/Help-*.js', route => route.fulfill({ contentType: 'text/javascript', body: "throw new Error('Help unavailable')" }));
  await page.goto('/#/dashboard');
  await page.getByText('Help and walkthrough', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
  await followTab(page, 'History');
  await expect(page.getByRole('heading', { name: 'History', level: 1 })).toBeVisible();
});
