import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

test('the Dashboard Add session action has contrast and keyboard focus in dark forced colors', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/#/dashboard');
  const header = page.getByRole('banner');
  const add = header.getByRole('button', { name: 'Add session', exact: true });
  await expect(add).toBeVisible();
  // Double the actual navbar-control text without claiming native browser zoom.
  await add.evaluate(element => {
    const font = Number.parseFloat(getComputedStyle(element).fontSize);
    element.style.fontSize = `${font * 2}px`;
  });
  const report = await new AxeBuilder({ page }).include('.navbar .nav-action').withRules(['color-contrast']).analyze();
  expect(report.violations.map(violation => [violation.id, violation.nodes.map(node => node.target)])).toEqual([]);
  await add.focus();
  await expect(add).toBeFocused();
  const outline = await add.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.outlineStyle, Number.parseFloat(style.outlineWidth)] as const;
  });
  expect(outline[0]).toBe('solid');
  expect(outline[1]).toBeGreaterThanOrEqual(2);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Add session' })).toBeVisible();
});
