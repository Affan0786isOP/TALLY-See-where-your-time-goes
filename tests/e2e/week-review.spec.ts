import { expect, test } from '@playwright/test';

for (const width of [320, 1280]) {
  test(`sample week at ${width}px preserves the Home route and study data`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
    await page.goto('/#/home');
    const before = await page.evaluate(() => localStorage.getItem('tally.data'));
    await page.getByRole('button', { name: 'How it works' }).press('Enter');
    const review = page.getByRole('region', { name: 'Where did the time go?' });
    await expect(review.getByRole('heading')).toBeFocused();
    await expect(review.getByText('Science is due for revision')).toBeInViewport();
    await expect(review.getByRole('listitem')).toHaveCount(7);
    await expect(review.getByText('30%')).toBeVisible();
    await expect.poll(() => review.evaluate(section => {
      const heights = Array.from(section.querySelectorAll('.review-bar'), bar => bar.getBoundingClientRect().height);
      return heights.map(height => Math.round(100 * height / heights[2]!));
    })).toEqual([33, 67, 100]);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(before);
    await expect(page).toHaveURL(/#\/home$/);
    await page.getByRole('link', { name: 'Tally home' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  });
}
