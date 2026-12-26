import { expect, SEED, test } from './fixtures';

const site = 'https://tally.affan.co.in/';
const pages = [
  { path: '/', url: site, h1: 'See where your time goes.' },
  { path: '/about', url: site + 'about', h1: 'What should I revise next?' },
];

for (const { path, url, h1 } of pages) {
  test(`${path} is complete before any script runs`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
    const description = await page.locator('meta[name=description]').getAttribute('content');
    expect(description!.length).toBeGreaterThan(70);
    expect(description!.length).toBeLessThanOrEqual(160);
    // Crawlable, though phones keep it inside the closed menu.
    await expect(page.locator('a[href="/about"]').first()).toBeAttached();
    await context.close();
  });

  test(`${path} keeps its title and content when the app mounts`, async ({ page, request }) => {
    const html = await (await request.get(path)).text();
    const title = /<title>(.*?)<\/title>/.exec(html)![1]!;
    await page.goto(path);
    await expect(page.locator('.prerender')).toHaveCount(0);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    for (const json of await page.locator('script[type="application/ld+json"]').allTextContents()) JSON.parse(json);
  });
}

test('returning students never see the prerendered Home on the way to Dashboard', async ({ page }) => {
  await page.addInitScript(value => localStorage.setItem('tally.data', value), JSON.stringify({
    ...SEED,
    sessions: [{ id: '1fa1f704-99e8-48cc-87c5-53916e84be8a', studyDate: '2026-12-16', subject: 'Maths', minutes: 35, confidence: 3, createdAt: 1 }],
  }));
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/assets/index-*.js', async route => { await held; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('.prerender').waitFor({ state: 'attached' });
  await expect(page.locator('.prerender')).toBeHidden();
  release();
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
});

test('old hash links still open About and app links on /about return to the site root', async ({ page }) => {
  await page.goto('/#/about');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What should I revise next?');
  await page.waitForLoadState('networkidle');
  await page.goto('/about#/history');
  await expect(page).toHaveURL('/#/history');
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
});

test('robots, sitemap and share images are published', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${site}sitemap.xml`);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1])).toEqual(pages.map(page => page.url));
  for (const image of ['/og.png', '/apple-touch-icon.png']) {
    expect((await request.get(image)).headers()['content-type']).toBe('image/png');
  }
});
