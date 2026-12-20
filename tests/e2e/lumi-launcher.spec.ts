import { expect, test } from './fixtures';

const name = 'Lumi · What should I study next?';

test('the Visi avatar opens Lumi and Escape restores focus', async ({ page }) => {
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  const launcher = page.getByRole('button', { name, exact: true });
  await expect(launcher).toBeInViewport();
  await expect(launcher.locator('canvas')).toBeVisible();
  await expect.poll(() => launcher.locator('canvas').evaluate((canvas: HTMLCanvasElement) =>
    Boolean(canvas.getContext('webgl') && canvas.width > 0 && canvas.height > 0))).toBe(true);
  await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  const dock = page.locator('.dock');
  if (page.viewportSize()!.width < 768 && await dock.isVisible()) {
    const launcherBox = await launcher.boundingBox();
    const dockBox = await dock.boundingBox();
    expect(launcherBox!.y + launcherBox!.height).toBeLessThanOrEqual(dockBox!.y);
  }
  await launcher.click();
  const panel = page.getByRole('dialog', { name: 'Lumi' });
  await expect(panel).toBeVisible();
  await expect(panel.getByLabel('Ask Lumi')).toBeVisible();
  await expect(launcher).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('heading', { name: 'Lumi' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(launcher).toBeFocused();
  await expect(launcher.locator('canvas')).toBeVisible();
});

test('a readable launcher remains when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'WebGLRenderingContext', { value: undefined });
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined });
  });
  await page.goto('/#/dashboard');
  const launcher = page.getByRole('button', { name, exact: true });
  await expect(launcher).toBeVisible();
  await expect(launcher).toHaveText('Lumi');
  await expect(launcher.locator('canvas')).toHaveCount(0);
  await launcher.click();
  await expect(page.getByLabel('Ask Lumi')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
});
