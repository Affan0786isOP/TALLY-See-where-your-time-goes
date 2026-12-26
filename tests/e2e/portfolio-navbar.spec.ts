import { expect, test } from '@playwright/test';

test('phone drawer routes across Tally and returns keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/home');
  const menu = page.getByRole('button', { name: 'Open navigation' });
  const drawer = page.getByRole('dialog', { name: 'Navigation' });
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  for (const [link, title] of [
    ['Open TALLY', 'Dashboard'], ['History', 'History'], ['Study tools', 'Study tools'],
  ] as const) {
    await menu.click();
    await drawer.getByRole('link', { name: link }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add session' })).toBeInViewport();
  }
  await menu.click();
  await drawer.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/#\/home$/);
});

test('primary links stay in order across public and study pages', async ({ page }) => {
  const mobile = page.viewportSize()!.width < 960;
  await page.goto('/#/home');
  const labels = ['Home', 'Dashboard', 'History', 'Study tools', 'About'];
  for (const [current, next] of [
    ['Home', 'History'], ['History', 'About'], ['About', 'Study tools'],
    ['Study tools', 'Dashboard'], ['Dashboard', 'Home'],
  ] as const) {
    if (mobile) await page.getByRole('button', { name: 'Open navigation' }).click();
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.locator('a:not(.nav-action)')).toHaveText(labels);
    await expect(nav.locator('a[aria-current=page]')).toHaveText(current);
    await nav.getByRole('link', { name: next, exact: true }).click();
    // Only public pages link to /about. Inside the app About stays a hash, behind the unsaved-work guard.
    await expect(page).toHaveURL('/#/' + next.toLowerCase().replace(' ', '-'));
    if (mobile) await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeHidden();
  }
});
