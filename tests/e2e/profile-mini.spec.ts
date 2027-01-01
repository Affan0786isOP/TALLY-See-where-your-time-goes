import { expect, test, type Page } from '@playwright/test';
import { describeHorizontalOverflow, followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('FT-16 phone mini timer offers the waiting break and steps aside for editing', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await selectSample(page);
  await followTab(page, 'Focus');
  await page.getByText('Pomodoro', { exact: true }).click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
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
  const lumiBox = await page.getByRole('button', { name: /Lumi ·/ }).boundingBox();
  expect(lumiBox).not.toBeNull();
  expect(lumiBox!.y + lumiBox!.height).toBeLessThanOrEqual(miniBox!.y);
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(fits, fits ? undefined : await describeHorizontalOverflow(page)).toBe(true);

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

test('FT-16 timed mini indicator tracks elapsed time and stays fixed on pause', async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await followTab(page, 'History');
  const mini = page.getByRole('complementary', { name: 'Focus timer' });
  const bar = mini.getByRole('progressbar', { name: 'Focus time elapsed' });
  await expect(bar).toBeVisible();
  await expect(bar).toHaveCSS('height', '6px');
  await page.clock.fastForward(5 * 60_000);
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(20);
  await mini.getByRole('button', { name: 'Pause' }).click();
  await expect(mini.getByRole('button', { name: 'Resume' })).toBeEnabled();
  const percent = Number(await bar.getAttribute('aria-valuenow'));
  expect(percent).toBeLessThan(21);
  await page.clock.fastForward(2 * 60_000);
  await expect(bar).toHaveAttribute('aria-valuenow', String(percent));
});

test('desktop mini timer stays below the sticky navigation while scrolling', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, 'Desktop sticky mini timer only.');
  await selectSample(page);
  const mini = page.getByRole('complementary', { name: 'Focus timer' });
  const navigation = page.getByRole('banner');
  const start = mini.getByRole('button', { name: 'Start focus' });
  await expect(start).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 450));
  await expect.poll(async () => {
    const [miniBox, navBox] = await Promise.all([mini.boundingBox(), navigation.boundingBox()]);
    return !!miniBox && !!navBox && miniBox.y >= navBox.y + navBox.height;
  }).toBe(true);
  await expect(start).toBeInViewport();
  await expect(start).toBeEnabled();
  // A visible button must also be clickable, not covered by sticky navigation.
  await start.click({ trial: true });
});
