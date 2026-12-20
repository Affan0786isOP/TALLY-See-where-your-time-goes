import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [320, 1280]) {
    test(`selected profile backup keyboard and accessibility: ${colorScheme}, ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      await page.emulateMedia({ colorScheme });
      await selectSample(page);
      const audit = () => new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect((await audit()).violations).toEqual([]);

      const opener = page.getByRole('region', { name: 'Manage data' }).getByRole('button', { name: 'Back up', exact: true });
      await opener.focus();
      await expect(opener).toBeFocused();
      await page.keyboard.press('Enter');
      const summary = page.getByRole('region', { name: 'Back up this device' });
      await expect(summary).toBeVisible();
      expect((await audit()).violations).toEqual([]);
      await summary.getByRole('button', { name: 'Download', exact: true }).focus();
      await expect(summary.getByRole('button', { name: 'Download', exact: true })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(summary).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }
}
