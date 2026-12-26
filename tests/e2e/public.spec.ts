import { openData } from './openData';
import AxeBuilder from '@axe-core/playwright';
import { expect, followTab, SEED, test } from './fixtures';

test('Home study tools stack on phones and share a row on desktop', async ({ page }) => {
  await page.goto('/#/home');
  const tools = page.getByRole('region', { name: 'Beyond this week.' });
  const headings = tools.getByRole('heading', { level: 3 });
  await expect(headings).toHaveText(['History', 'Study streak', 'Exams']);
  await page.evaluate(() => document.fonts.ready);
  const positions = await headings.evaluateAll(items => items.map(item => {
    const { x, y } = item.getBoundingClientRect();
    return { x, y };
  }));
  const phone = await page.evaluate(() => matchMedia('(max-width: 58rem)').matches);
  expect(new Set(positions.map(p => p.x)).size).toBe(phone ? 1 : 3);
  expect(new Set(positions.map(p => p.y)).size).toBe(phone ? 3 : 1);
  expect(await tools.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('Home closing keeps the actions, privacy note and footer together', async ({ page, browserName }) => {
  await page.goto('/#/home');
  const closing = page.getByRole('region', { name: 'Make time count.' });
  const open = closing.getByRole('link', { name: 'Open TALLY' });
  const about = closing.getByRole('link', { name: 'About Tally' });
  const footer = page.getByRole('contentinfo');
  await closing.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(closing).toBeInViewport({ ratio: 1 });
  // WebKit can round the document scroll limit down by a fraction of a pixel.
  await expect(footer).toBeInViewport({ ratio: .99 });
  const gap = await closing.evaluate(section => {
    const note = section.querySelector('p')!.getBoundingClientRect();
    return document.querySelector('footer')!.getBoundingClientRect().top - note.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(16);
  expect(gap).toBeLessThanOrEqual(48);
  // Playwright WebKit skips links in its default Tab cycle.
  if (browserName !== 'webkit') {
    await open.focus();
    await page.keyboard.press('Tab');
    await expect(about).toBeFocused();
  }
  await about.press('Enter');
  await expect(page).toHaveURL('/about');
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('keyboard navigation focuses About after the first chunk finishes loading', async ({ page }) => {
  let releaseChunk!: () => void;
  const waitForRelease = new Promise<void>(resolve => { releaseChunk = resolve; });
  await page.route('**/assets/About-*.js', async route => {
    await waitForRelease;
    await route.continue();
  });
  // Public pages load /about in full. The app opens it in place, where the chunk can be late.
  await page.goto('/#/dashboard');
  try {
    const about = page.getByRole('link', { name: 'About TALLY' });
    await about.press('Enter');
    await expect(page).toHaveURL(/#\/about$/);
    await expect(page.getByRole('status').filter({ hasText: 'Loading About' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0);
  } finally {
    releaseChunk();
  }
  await expect(page.getByRole('heading', { level: 1, name: 'What should I revise next?' })).toBeFocused();
});

test('empty entry, fictional week, About and Dashboard share navigation without writing records', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.locator('.dock')).toHaveCount(0);
  const links = page.locator('.public-footer a');
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    const box = await link.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  const review = page.getByRole('region', { name: 'Where did the time go?' });
  await expect(review.getByText('Last studied 3 days ago. Today’s session covers Motion.')).toBeVisible();
  await expect(page.locator('.story-meter')).toContainText('6 h 30 min left');
  await expect(page.locator('.story-meter')).toContainText('35%');
  await expect(page.locator('.story-facts')).toContainText('1/5 on Thursday');
  const bracket = await page.locator('.story-add svg').evaluate(svg => {
    const track = document.querySelector('.story-track')!.getBoundingClientRect();
    const rect = svg.getBoundingClientRect();
    return [rect.left, rect.right].map(x => Math.round(1000 * (x - track.left) / track.width));
  });
  expect(bracket).toEqual([300, 350]);
  const session = page.getByRole('region', { name: 'One more Science session.' });
  const result = session.getByRole('heading', { level: 3, name: 'What changed?' });
  await expect(result).toBeVisible();
  const gap = await session.evaluate(section => {
    const content = section.querySelector('.story-grid')!.getBoundingClientRect();
    return section.querySelector('.story-insights h3')!.getBoundingClientRect().top - content.bottom;
  });
  expect(gap).toBeGreaterThan(0);
  expect(gap).toBeLessThanOrEqual(64);
  await followTab(page, 'About');
  await expect(page).toHaveURL('/about');
  await expect(page).toHaveTitle(/How Tally works/);
  await expect(page.locator('.maths-equation')).toHaveText('210 \u00f7 600 \u00d7 100 = 35%');
  await expect(page.locator('.about-creator a')).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/Affan0786isOP');
  await expect(page.getByRole('link', { name: 'Portfolio' })).toHaveAttribute('href', 'https://affan.co.in/');
  await page.reload();
  await expect(page.locator('.dock')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.locator('main .open-tally').press('Enter');
  await expect(page.locator('h1')).toHaveText('Dashboard');
  // Leaving for /about is a full navigation, which cancels anything still loading.
  await page.waitForLoadState('networkidle');
  await page.goBack();
  await expect(page).toHaveURL('/about');
  await page.waitForLoadState('networkidle');
  await page.goForward();
  await expect(page.locator('h1')).toHaveText('Dashboard');
  await page.getByRole('link', { name: 'About TALLY' }).click();
  await expect(page.locator('h1')).toHaveText(/revise next/);
});

test('public routes isolate records and never recover unreadable data, even on theme change', async ({ page }) => {
  await page.goto('/#/about');
  for (const raw of ['broken', JSON.stringify({ ...SEED, schemaVersion: 99 })]) {
    // Let About finish loading Newsreader before a full navigation can cancel it.
    await page.locator('.about-hero').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(value => localStorage.setItem('tally.data', value), raw);
    await page.goto('/');
    await expect(page).toHaveURL(/#\/home$/);
    await page.locator('.theme-toggle').click();
    await expect(page.getByRole('status')).toContainText('could not be saved');
    await followTab(page, 'About');
    expect(await page.evaluate(() => [localStorage.getItem('tally.data'), localStorage.getItem('tally.recovery')])).toEqual([raw, null]);
  }
});

test('preferences stay on Home, saved sessions or exams enter Dashboard, explicit About wins', async ({ page }) => {
  const id = '1fa1f704-99e8-48cc-87c5-53916e84be8a';
  const subject = 'Private subject';
  await page.goto('/#/home');
  for (const [index, record] of [
    { goalMinutes: 450, theme: 'dark' },
    { exams: [{ id, name: 'Private exam', subject, examDate: '2026-12-20' }] },
    { sessions: [{ id, studyDate: '2026-12-16', subject, minutes: 35, confidence: 3, createdAt: 1 }] },
  ].entries()) {
    const raw = JSON.stringify({ ...SEED, ...record });
    await page.evaluate(value => localStorage.setItem('tally.data', value), raw);
    await page.goto('/');
    await expect(page).toHaveURL(index ? /#\/dashboard$/ : /#\/home$/);
    await page.goto('/#/about');
    await expect(page.locator('.about-hero')).toBeVisible();
    await expect(page.locator('main')).not.toContainText(subject);
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(raw);
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test('public contrast, landmarks and page width in ' + colorScheme, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const route of ['home', 'about']) {
      await page.goto('/#/' + route);
      await expect(page.locator('h1')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
    }
  });
}

test('a public Back destination protects the draft and reset restores first entry', async ({ page }) => {
  await page.goto('/#/about');
  await page.locator('main .open-tally').click();
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Add session' }).click();
  await page.getByLabel('Minutes studied').fill('45');
  await page.goBack();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.getByLabel('Minutes studied')).toHaveValue('45');
  await page.goBack();
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(page.locator('.about-hero')).toBeVisible();
  await page.goForward();
  await openData(page);
  await page.getByRole('main').getByRole('button', { name: 'Clear all data', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Clear all data', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/');
  await expect(page).toHaveURL(/#\/home$/);
});

test('About keeps the reminder in reach and the closing links in keyboard order', async ({ page, browserName }) => {
  await page.goto('/#/about');
  await expect(page.locator('h1')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (page.viewportSize()!.width >= 1280) {
    for (const [width, height] of [[1280, 720], [1440, 900]] as const) {
      await page.setViewportSize({ width, height });
      await expect(page.getByRole('figure')).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('heading', { name: /What sets a reminder/ })).toBeInViewport({ ratio: 1 });
    }
  }
  const main = page.getByRole('main');
  const links = main.getByRole('link');
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    const box = await link.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  if (browserName !== 'webkit') {
    await main.getByRole('link', { name: 'Portfolio' }).focus();
    await page.keyboard.press('Tab');
    await expect(main.getByRole('link', { name: 'GitHub' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(main.getByRole('link', { name: 'Open TALLY' })).toBeFocused();
  }
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('Home and About reflow on a 320px viewport with doubled text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/home');
  // Preserve the narrow CSS viewport and enlarge rem sizes, plus fixed-size controls.
  const enlarge = () => page.addStyleTag({ content: `
    html { font-size: 200%; }
    :root {
      --text-label-size: .875rem; --text-label-lh: 1.25rem;
      --text-control-size: 1rem; --text-control-lh: 1.5rem;
    }
    body, .primary-button, .text-button, .icon-button { font-size: 1rem; }
  ` });
  await enlarge();
  await page.evaluate(() => document.fonts.ready);
  const footer = page.getByRole('contentinfo');
  const about = footer.getByRole('link', { name: 'About', exact: true });
  expect(await about.evaluate(el => getComputedStyle(el).fontSize)).toBe('28px');
  const fits = () => page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const content = [document.querySelector('main'), document.querySelector('footer')];
    return { width, scroll: document.documentElement.scrollWidth, content: content.map(el => el!.scrollWidth - el!.clientWidth) };
  });
  expect(await fits()).toEqual({ width: 320, scroll: 320, content: [0, 0] });

  const review = page.getByRole('region', { name: 'Where did the time go?' });
  await page.getByRole('button', { name: 'How it works' }).press('Enter');
  await expect(review.getByRole('heading', { level: 2 })).toBeFocused();
  const firstRun = page.locator('.home-intro').getByRole('link', { name: 'Open TALLY' });
  await about.press('Enter');
  await expect(page).toHaveURL('/about');
  await enlarge();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await fits()).toEqual({ width: 320, scroll: 320, content: [0, 0] });
  const home = footer.getByRole('link', { name: 'Home', exact: true });
  await home.press('Enter');
  await expect(page).toHaveURL('/#/home');
  await enlarge();
  await expect(firstRun).toBeVisible();
  await firstRun.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeFocused();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});
