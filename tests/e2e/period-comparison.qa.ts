import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

const fixture = '/tests/e2e/fixtures/period-comparison.html';

for (const theme of ['light', 'dark'] as const) {
  test(`comparison stays readable and quiet at default and enlarged text in ${theme}`, async ({ page }) => {
    await page.goto(`${fixture}?theme=${theme}`);
    const card = page.getByRole('region', { name: 'Weekly comparison' });
    await expect(card.getByText('Last 7 days', { exact: true })).toBeVisible();
    await expect(card.getByText('Previous 7 days', { exact: true })).toBeVisible();
    await expect(card.getByText('13 December 2026', { exact: true })).toBeVisible();
    await expect(card.getByText('19 December 2026', { exact: true })).toBeVisible();
    await expect(card.getByText('6 December 2026', { exact: true })).toBeVisible();
    await expect(card.getByText('12 December 2026', { exact: true })).toBeVisible();
    await expect(card.getByText('1 h 30 min', { exact: true })).toBeVisible();
    await expect(card.getByText('30 min', { exact: true })).toBeVisible();
    await expect(card.getByText('1 h more logged than in the previous 7 days.')).toBeVisible();
    const info = card.getByText('How it works');
    await info.focus();
    await page.keyboard.press('Enter');
    await expect(card.getByText(/today, which is still in progress/)).toBeVisible();
    await expect(card.getByRole('progressbar')).toHaveCount(0);
    await expect(card.locator('svg[aria-hidden="true"]')).toHaveCount(2);
    await expect(card.locator('[aria-live], [role="status"], [role="alert"]')).toHaveCount(0);

    for (const enlarged of [false, true]) {
      if (enlarged) {
        await page.addStyleTag({ content: `
          html { font-size: 200%; }
          .period-comparison {
            font-size: 1rem;
            line-height: 1.5;
            --text-section-size: 1.375rem;
            --text-section-lh: 1.75rem;
            --text-label-size: .875rem;
            --text-label-lh: 1.25rem;
          }
        ` });
        expect(await card.evaluate(el => getComputedStyle(el).fontSize)).toBe('32px');
      }
      const sizes = await card.evaluate(el => ({
        panelScroll: el.scrollWidth,
        panelWidth: el.clientWidth,
        documentScroll: document.documentElement.scrollWidth,
        documentWidth: document.documentElement.clientWidth,
      }));
      expect(sizes.panelScroll).toBeLessThanOrEqual(sizes.panelWidth);
      expect(sizes.documentScroll).toBeLessThanOrEqual(sizes.documentWidth);
      const before = page.getByRole('button', { name: 'Before comparison' });
      const after = page.getByRole('button', { name: 'After comparison' });
      await before.focus();
      await page.keyboard.press('Tab');
      await expect(info).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(after).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(info).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(before).toBeFocused();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }

    await page.goto(`${fixture}?theme=${theme}&scenario=empty`);
    await expect(card.getByText('No saved sessions for these dates', { exact: true })).toHaveCount(2);
    await expect(card.locator('svg')).toHaveCount(0);
    await expect(card.getByText(/more logged|less logged|same time/i)).toHaveCount(0);

    await page.goto(`${fixture}?theme=${theme}&scenario=unavailable`);
    await expect(card.getByText('Records unavailable', { exact: true })).toHaveCount(2);
    await expect(card.getByText('No saved sessions for these dates', { exact: true })).toHaveCount(0);
    await expect(card.locator('svg')).toHaveCount(0);
  });
}
