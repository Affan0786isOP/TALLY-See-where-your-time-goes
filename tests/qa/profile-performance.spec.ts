import { expect, followTab, primaryNavigation, SEED, test } from '../e2e/fixtures';

// Diagnostic only. Measure the click through the second animation frame, excluding
// Playwright actionability checks and report delivery from the elapsed time.
test('Q-022 selected profile navigation with dense History', async ({ page }, info) => {
  const now = new Date('2026-12-19T12:00:00+05:30');
  await page.clock.setFixedTime(now);
  const sessions = Array.from({ length: 1499 }, (_, index) => {
    const date = new Date(+now - Math.max(0, Math.ceil((index - 1438) / 2)) * 86400000);
    return {
      id: 'd5000000-0000-4000-8000-' + String(index + 1).padStart(12, '0'),
      subject: 'Fictional subject ' + index % 8, topic: 'Topic ' + index,
      studyDate: date.toISOString().slice(0, 10), createdAt: +date - index * 1000,
      minutes: index < 1439 ? 1 : 20, confidence: 3,
    };
  });
  await page.goto('/#/dashboard');
  await page.evaluate(data => localStorage.setItem('tally.data', JSON.stringify(data)), { ...SEED, sessions });
  await page.reload();
  await page.getByText('Local profiles', { exact: true }).click();
  for (const name of ['Review local copy', 'Create separate copy', 'Use separate profile']) {
    await page.getByRole('button', { name, exact: true }).click();
  }
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await followTab(page, 'Dashboard');
    const nav = await primaryNavigation(page);
    const link = nav.getByRole('link', { name: 'History', exact: true });
    await link.evaluate(element => {
      element.addEventListener('click', () => {
        const start = performance.now();
        const tasks: number[] = [];
        const observer = PerformanceObserver.supportedEntryTypes.includes('longtask')
          ? new PerformanceObserver(list => tasks.push(...list.getEntries().map(entry => entry.duration))) : null;
        observer?.observe({ type: 'longtask' });
        requestAnimationFrame(() => {
          const first = performance.now();
          requestAnimationFrame(() => {
            const end = performance.now();
            tasks.push(...(observer?.takeRecords() ?? []).map(entry => entry.duration));
            observer?.disconnect();
            document.documentElement.dataset.historyTiming = JSON.stringify({
              firstFrameMs: first - start, nextFrameMs: end - first, elapsedMs: end - start,
              longTasks: observer ? tasks : null,
              rows: document.querySelectorAll('[data-edit]').length,
            });
          });
        });
      }, { capture: true, once: true });
    });
    await link.click();
    await expect(page.locator('.history-count')).toHaveText('1499 sessions');
    await page.waitForFunction(() => document.documentElement.dataset.historyTiming);
    const raw = await page.evaluate(() => {
      const value = document.documentElement.dataset.historyTiming!;
      delete document.documentElement.dataset.historyTiming;
      return value;
    });
    console.info(info.project.name, width, raw);
    expect(JSON.parse(raw).rows).toBe(sessions.length);
  }
});
