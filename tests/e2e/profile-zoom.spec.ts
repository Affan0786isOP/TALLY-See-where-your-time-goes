import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

async function openTool(page: import('@playwright/test').Page, label: string) {
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: label }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) await panel.locator('summary').focus().then(() => page.keyboard.press('Enter'));
  await expect(panel).toHaveJSProperty('open', true);
  return panel;
}

test('selected profile remains reflowable and keyboard accessible with 200% text at 320px', async ({ page }) => {
  await selectSample(page);
  await page.setViewportSize({ width: 320, height: 800 });
  // Text-size simulation only; this does not claim to emulate browser or OS zoom.
  const title = page.getByRole('heading', { level: 1 });
  const initial = await title.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  await page.evaluate(() => {
    // Resize authored pixel sizes too. Changing only the root misses fixed-size text.
    function scale(rules: CSSRuleList) {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSGroupingRule) scale(rule.cssRules);
        if (!(rule instanceof CSSStyleRule)) continue;
        for (const prop of ['font-size', 'line-height']) {
          const value = rule.style.getPropertyValue(prop);
          if (/^[\d.]+px$/.test(value)) rule.style.setProperty(prop, 2 * parseFloat(value) + 'px');
        }
      }
    }
    for (const sheet of Array.from(document.styleSheets)) scale(sheet.cssRules);
    document.documentElement.style.fontSize = '200%';
  });
  expect(await title.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(initial * 2);
  const noHorizontalOverflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  async function openNavigation() {
    const menu = page.getByRole('button', { name: 'Open navigation' });
    if (await menu.isVisible()) await menu.press('Enter');
  }
  const primary = page.getByRole('navigation', { name: 'Primary' });
  const historyLink = primary.getByRole('link', { name: 'History', exact: true });
  await openNavigation();
  await historyLink.focus();
  await expect(historyLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
  await noHorizontalOverflow();

  const toolsLink = primary.getByRole('link', { name: 'Study tools', exact: true });
  await openNavigation();
  await toolsLink.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Study tools' })).toBeVisible();
  await noHorizontalOverflow();

  const progress = await openTool(page, 'Personal progress');
  const milestones = progress.getByRole('checkbox', { name: 'Show milestones' });
  await milestones.focus();
  await page.keyboard.press('Space');
  await expect(milestones).toBeChecked();
  const saveProgress = progress.getByRole('button', { name: 'Save choices' });
  await saveProgress.focus();
  await page.keyboard.press('Enter');
  await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
  await noHorizontalOverflow();

  const preferences = await openTool(page, 'Preferences');
  const compact = preferences.getByRole('radio', { name: 'Compact' });
  await compact.focus();
  await page.keyboard.press('Space');
  await expect(compact).toBeChecked();
  const savePreferences = preferences.getByRole('button', { name: 'Save preferences' });
  await savePreferences.focus();
  await page.keyboard.press('Enter');
  await expect(preferences.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
  await noHorizontalOverflow();

  await openNavigation();
  await historyLink.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add session', exact: true })).toBeVisible();
  await noHorizontalOverflow();
});
