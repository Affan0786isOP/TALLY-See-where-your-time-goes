import { expect, test } from '@playwright/test';

test('enlarged closing and footer links fit a 320px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/home');
  await page.addStyleTag({ content: 'html { font-size: 24px }' });
  await page.locator('.story-close').waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const selector of ['.story-close', '.public-footer']) {
    const block = page.locator(selector);
    expect(await block.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    for (const link of await block.getByRole('link').all()) {
      const box = await link.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  }
});

test('the session and its result fit with enlarged text and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/home');
  await page.addStyleTag({ content: 'html { font-size: 24px }' });
  const session = page.locator('.story-session');
  await session.waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 1024, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    const layout = await session.evaluate(section => {
      const track = section.querySelector('.story-track')!;
      return {
        overflow: [...section.querySelectorAll('.story-grid, .story-sheet, .story-time, li')]
          .some(el => el.scrollWidth > el.clientWidth + 1),
        fill: Math.round(100 * track.firstElementChild!.getBoundingClientRect().width / track.getBoundingClientRect().width),
      };
    });
    expect(layout).toEqual({ overflow: false, fill: 35 });
  }
});

test('enlarged weekday labels stay separate on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/home');
  await page.addStyleTag({ content: 'html { font-size: 24px }' });
  await page.locator('.review-day').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const labels = await page.locator('.review-day').evaluateAll(days => days.map(day => {
    const range = document.createRange();
    range.selectNodeContents(day);
    const { left, right } = range.getBoundingClientRect();
    return { left, right };
  }));
  expect(labels).toHaveLength(7);
  for (let i = 1; i < labels.length; i++) {
    expect(labels[i]!.left).toBeGreaterThan(labels[i - 1]!.right);
  }
});

for (const [width, height] of [[320, 640], [390, 844], [1280, 720], [1440, 900]] as const) {
  test(`Home opening at ${width}×${height} shows the actions and leads into the sample week`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#/home');
    const opening = page.locator('.home-hero');
    await opening.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await expect(opening.getByRole('link', { name: /Open Tally/i })).toBeInViewport({ ratio: 1 });
    await expect(opening.getByRole('button', { name: 'How it works' })).toBeInViewport({ ratio: 1 });
    await expect(opening.getByText('No account needed. Your records stay in this browser.')).toBeInViewport({ ratio: 1 });
    if (width >= 1280) {
      await expect(opening.locator('.sample-week')).toBeInViewport({ ratio: 1 });
      await expect(page.getByText('A week in review')).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('heading', { name: 'Where did the time go?' })).toBeInViewport({ ratio: 1 });
    }
  });
}

for (const width of [320, 1280]) {
  test(`sample week at ${width}px preserves the Home route and study data`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 720 });
    await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
    await page.goto('/#/home');
    const before = await page.evaluate(() => localStorage.getItem('tally.data'));
    await page.getByRole('button', { name: 'How it works' }).press('Enter');
    const review = page.getByRole('region', { name: 'Where did the time go?' });
    await expect(review.getByRole('heading')).toBeFocused();
    await expect(review.getByText('Science is due for revision')).toBeInViewport();
    await expect(review.getByText(/Today’s session covers Motion/)).toBeInViewport({ ratio: 1 });
    const gap = await page.evaluate(() => {
      const chart = document.querySelector('.review-sheet')!.getBoundingClientRect();
      const session = document.querySelector('.story-session .figure-label')!.getBoundingClientRect();
      return session.top - chart.bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(width === 320 ? 36 : 64);
    expect(gap).toBeLessThanOrEqual(width === 320 ? 56 : 96);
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

for (const colorScheme of ['light', 'dark'] as const) {
  test(`Open TALLY keeps contrasting text on hover and press in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    for (const route of ['home', 'about']) {
      await page.goto('/#/' + route);
      await page.locator(route === 'home' ? '.story-close' : '.about-hero').waitFor();
      await page.evaluate(() => document.fonts.ready);
      const links = page.locator('main .open-tally');
      await expect(links).toHaveCount(route === 'home' ? 2 : 1);
      for (const link of await links.all()) {
        const normal = await link.evaluate(el => getComputedStyle(el).color);
        await link.hover();
        await expect(link).toHaveCSS('color', normal);
        await page.mouse.down();
        await expect(link).toHaveCSS('color', normal);
        await page.mouse.move(0, 0);
        await page.mouse.up();
      }
    }
  });
}
