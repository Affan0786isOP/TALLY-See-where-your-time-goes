import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

// Study tools hosts four native <details> panels; each is opened by keyboard here.
const TOOLS = ['Study reports', 'Study plan', 'Personal progress', 'Preferences'] as const;

const audit = (page: Page) => new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`selected profile study tools keyboard, navigation and accessibility: ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await selectSample(page);
    await followTab(page, 'Study tools');
    await expect(page).toHaveURL(/study-tools/);

    for (const tool of TOOLS) {
      const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: tool }) });
      const summary = panel.locator('summary').first();
      await expect(panel).toHaveJSProperty('open', false);
      await summary.focus();
      await expect(summary).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(panel).toHaveJSProperty('open', true);
      await expect(panel.getByRole('heading', { level: 2 }).first()).toBeVisible();
      await expect(summary).toBeFocused();

      expect((await audit(page)).violations, `${tool} axe`).toEqual([]);
      await expectNoHorizontalOverflow(page);
    }

    // All four are expanded together: the combined page must still pass.
    expect((await audit(page)).violations).toEqual([]);
    await expectNoHorizontalOverflow(page);
  });
}
