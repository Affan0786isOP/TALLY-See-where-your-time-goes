import { type Locator } from '@playwright/test';
import { expect, test } from './fixtures';

const name = 'Lumi · What should I study next?';

// Firefox's Playwright headless runner registers an agent stylesheet with
// scrollbar-width:none !important on every element. Check the active author
// rules there, and computed width in engines where the runner does not mask it.
async function expectScrollbarWidth(element: Locator, expected: string, firefoxHeadless: boolean) {
  if (!firefoxHeadless) {
    await expect(element).toHaveCSS('scrollbar-width', expected);
    return;
  }
  const authored = await element.evaluate(el => {
    const matching: { specificity: number; order: number; value: string }[] = [];
    function visit(rules: CSSRuleList) {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule && !matchMedia(rule.conditionText).matches) continue;
        if (rule instanceof CSSSupportsRule && !CSS.supports(rule.conditionText)) continue;
        if (rule instanceof CSSStyleRule) {
          const value = rule.style.getPropertyValue('scrollbar-width');
          if (value && el.matches(rule.selectorText)) {
            // The app's width declarations use only the universal selector
            // and the .lumi-panel class, including the forced-colours rules.
            matching.push({ specificity: rule.selectorText === '*' ? 0 : 1, order: matching.length, value });
          }
        } else if (rule instanceof CSSGroupingRule) visit(rule.cssRules);
      }
    }
    for (const sheet of document.styleSheets) visit(sheet.cssRules);
    return matching.sort((a, b) => b.specificity - a.specificity || b.order - a.order)[0]?.value;
  });
  expect(authored).toBe(expected);
}

test('theme scrollbars are customised but Lumi scrolls without a visible scrollbar', async ({ page, browserName }, testInfo) => {
  const firefoxHeadless = browserName === 'firefox' && testInfo.project.use.headless !== false;
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 560 });
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  const root = page.locator('html');
  await expectScrollbarWidth(root, 'thin', firefoxHeadless);
  const light = await root.evaluate(el => getComputedStyle(el).scrollbarColor);
  expect(light).not.toBe('auto');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  const dark = await root.evaluate(el => getComputedStyle(el).scrollbarColor);
  expect(dark).not.toBe(light);
  expect(dark).not.toBe('auto');

  const launcher = page.getByRole('button', { name, exact: true });
  await launcher.click();
  const panel = page.getByRole('dialog', { name: 'Lumi' });
  const input = panel.getByLabel('Ask Lumi');
  await expect(input).toBeVisible();
  await expectScrollbarWidth(panel, 'none', firefoxHeadless);
  await expect(panel).toHaveCSS('overflow-y', 'auto');
  expect(await panel.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  const box = await panel.boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => panel.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await input.focus();
  await expect(input).toBeFocused();
  await expect(input).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
});

test('forced colours retain native accessible scrollbars', async ({ page, browserName }, testInfo) => {
  const firefoxHeadless = browserName === 'firefox' && testInfo.project.use.headless !== false;
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto('/#/dashboard');
  test.skip(!await page.evaluate(() => matchMedia('(forced-colors: active)').matches), 'Forced-colours emulation is not supported by this engine.');
  await expectScrollbarWidth(page.locator('html'), 'auto', firefoxHeadless);
  await expect(page.locator('html')).toHaveCSS('scrollbar-color', 'auto');
  await page.getByRole('button', { name, exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Lumi' });
  await expectScrollbarWidth(panel, 'auto', firefoxHeadless);
  await expect(panel.getByLabel('Ask Lumi')).toBeVisible();
});
