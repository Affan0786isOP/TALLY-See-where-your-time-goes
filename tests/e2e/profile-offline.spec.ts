import { expect, followTab, SEED, test } from './fixtures';
import { sampleS } from '../fixtures/history';
import { selectSample } from './profileCrashFixture';

test('selected profile stays usable offline across core navigation and saves to History', async ({ page }) => {
  await selectSample(page);
  // The already-open profile's optional avatar must have settled before proving warm offline use.
  await expect(page.locator('[data-lumi-avatar-ready]')).toHaveText('Lumi');
  const networkAttempts: string[] = [];
  page.on('request', request => {
    if (/^https?:/i.test(request.url())) networkAttempts.push(request.url());
  });
  page.on('websocket', socket => networkAttempts.push(socket.url()));
  await page.context().setOffline(true);

  for (const tab of ['Dashboard', 'History', 'Study tools', 'Focus']) {
    await followTab(page, tab);
    await expect(page.getByRole('main')).toBeVisible();
    if (tab === 'Study tools') {
      const art = page.locator('.exam-art use');
      await expect(art).toHaveAttribute('href', '#tally-exam-art');
      expect(await art.evaluate(node => (node as SVGGraphicsElement).getBBox().width)).toBeGreaterThan(0);
    }
  }

  await followTab(page, 'History');
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add session' });
  await dialog.getByLabel('Subject', { exact: true }).fill('Fictional Offline Astronomy');
  await dialog.getByLabel('Minutes studied').fill('25');
  await dialog.getByRole('radio', { name: '4', exact: true }).press('Space');
  await dialog.getByRole('button', { name: 'Save session', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: 'Fictional Offline Astronomy' })).toBeVisible();
  expect(networkAttempts).toEqual([]);
});

test('a cold optional Lumi avatar waits for connectivity during already-open offline navigation', async ({ page }, testInfo) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.addInitScript(value => localStorage.setItem('tally.data', value), JSON.stringify({
    ...SEED, sessions: [sampleS[0]],
  }));
  const initial: string[] = [];
  page.on('request', request => initial.push(request.url()));
  // Open a populated History first so the application is connected, but its Dashboard avatar is cold.
  await page.goto('/#/history');
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: 'Maths' })).toBeVisible();
  expect(initial.filter(url => /\/(?:LauncherAvatar|canRenderAvatar|Avatar)-[^/]+\.js(?:\?|$)/.test(url))).toEqual([]);

  const networkAttempts: string[] = [];
  page.on('request', request => {
    if (/^https?:/i.test(request.url())) networkAttempts.push(request.url());
  });
  page.on('websocket', socket => networkAttempts.push(socket.url()));
  await page.context().setOffline(true);
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
  await followTab(page, 'Dashboard');
  await expect(page.getByRole('button', { name: 'Lumi · What should I study next?' })).toHaveText('Lumi');
  await expect(page.locator('[data-lumi-avatar-ready]')).toHaveCount(0);
  const weekArt = page.locator('svg.week-art use');
  await expect(weekArt).toHaveAttribute('href', '#tally-week-art');
  if (await page.locator('svg.week-art').isVisible()) {
    expect(await weekArt.evaluate(node => (node as SVGGraphicsElement).getBBox().width)).toBeGreaterThan(0);
  }
  await testInfo.attach('Lumi offline fallback (fictional data)', { body: await page.screenshot(), contentType: 'image/png' });
  await followTab(page, 'History');
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add session' });
  await dialog.getByLabel('Subject', { exact: true }).fill('Fictional Offline Physics');
  await dialog.getByLabel('Minutes studied').fill('20');
  await dialog.getByRole('radio', { name: '4', exact: true }).press('Space');
  await dialog.getByRole('button', { name: 'Save session', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: 'Fictional Offline Physics' })).toBeVisible();
  await followTab(page, 'Dashboard');
  expect(networkAttempts).toEqual([]);

  // Reconnection restores the visual avatar without changing study records or the accessible launcher.
  await page.context().setOffline(false);
  await expect(page.locator('[data-lumi-avatar-ready]')).toHaveText('Lumi');
  await followTab(page, 'History');
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: 'Fictional Offline Physics' })).toBeVisible();
});

test('first-study artwork stays available during cold offline navigation', async ({ page }) => {
  await page.goto('/#/history');
  await expect(page.getByRole('heading', { name: 'History', level: 1 })).toBeVisible();
  const requests: string[] = [];
  page.on('request', request => {
    if (/^https?:/i.test(request.url())) requests.push(request.url());
  });
  await page.context().setOffline(true);
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
  await followTab(page, 'Dashboard');
  const art = page.locator('svg.first-study-art use');
  await expect(art).toHaveAttribute('href', '#tally-first-study');
  expect(await art.evaluate(node => (node as SVGGraphicsElement).getBBox().width)).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Add your first session' })).toBeVisible();
  expect(requests).toEqual([]);
});
