import AxeBuilder from '@axe-core/playwright';
import { dashboardExample } from '../fixtures/dashboard';
import { expect, SEED, test } from './fixtures';

for (const { width, colorScheme, goalMinutes, expectedPercent } of [
  { width: 1280, colorScheme: 'light', goalMinutes: 600, expectedPercent: '30%' },
  { width: 320, colorScheme: 'dark', goalMinutes: 120, expectedPercent: '150%' },
] as const) {
  test(`weekly goal stays visible with ${colorScheme} forced colors at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.emulateMedia({ forcedColors: 'active', colorScheme, reducedMotion: 'reduce' });
    await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
    await page.addInitScript(seed => localStorage.setItem('tally.data', JSON.stringify(seed)), {
      ...SEED, sessions: dashboardExample, goalMinutes,
    });
    await page.goto('/#/dashboard');
    const week = page.getByRole('region', { name: 'Your week' });
    const bar = week.getByRole('progressbar', { name: 'Weekly goal progress' });
    await expect(bar).toHaveAttribute('aria-valuetext', new RegExp(expectedPercent));
    const contrast = await new AxeBuilder({ page }).include('.goal-card').withRules(['color-contrast']).analyze();
    expect(contrast.violations.map(violation => [violation.id, violation.nodes.map(node => node.target)])).toEqual([]);
    const barStyles = await bar.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.outlineStyle, style.backgroundColor, getComputedStyle(el.firstElementChild!).backgroundColor];
    });
    expect(barStyles[0]).toBe('solid');
    expect(barStyles[1]).not.toBe(barStyles[2]);
    const edit = week.getByRole('button', { name: 'Edit goal' });
    await edit.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Edit weekly goal' })).toBeVisible();
  });
}
