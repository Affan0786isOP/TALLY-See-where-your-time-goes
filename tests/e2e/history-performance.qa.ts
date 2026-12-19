import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cpus } from 'node:os';
import type { Browser, BrowserContextOptions, Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { SEED, expect, test, followTab, observeErrors } from './fixtures';

const NOW = new Date('2026-12-16T12:00:00+05:30');
const DAY_MS = 86_400_000;
const TAG = 'Unique perf needle';
const CPU_RATE = 4;
const SUBJECTS = ['Maths', 'Science', 'English', 'History', 'Physics', 'Chemistry', 'Biology', 'Geography'];
const cases = [
  { name: 'control', todayRows: 1, rows: 61, weekText: '40% · 4 h 1 min of 10 h' },
  { name: 'dense', todayRows: 1439, rows: 1499, weekText: '279% · 27 h 59 min of 10 h' },
] as const;

type Sample = { paintOpportunityMs: number; longestOverlapMs: number | null; rows: number };
type MeasurementWindow = Window & { historyClearMeasurement?: Promise<Sample> };

function makeFixture(todayRows: number): Session[] {
  const rows: Session[] = [];
  for (let day = 0; day <= 30; day++) {
    const date = new Date(NOW.getTime() - day * DAY_MS);
    for (let j = 0; j < (day === 0 ? todayRows : 2); j++) {
      const serial = rows.length;
      rows.push({
        id: `d5000000-0000-4000-8000-${String(serial + 1).padStart(12, '0')}`,
        studyDate: date.toISOString().slice(0, 10),
        createdAt: date.getTime() - 3600_000 + j * 1000,
        subject: SUBJECTS[serial % SUBJECTS.length]!,
        topic: serial === 0 ? TAG : `Fictional topic ${serial + 1}`,
        minutes: day === 0 ? 1 : 20,
        confidence: 3,
      });
    }
  }
  return rows;
}

function distributionHashes(root: string, path = root): Record<string, string> {
  return Object.fromEntries(readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const next = join(path, entry.name);
    return entry.isDirectory()
      ? Object.entries(distributionHashes(root, next))
      : [[next.slice(root.length + 1), createHash('sha256').update(readFileSync(next)).digest('hex')]];
  }));
}

const afterTwoFrames = (page: Page) => page.evaluate(() =>
  new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
);

async function measureClear(page: Page, rows: number) {
  const historyCount = page.locator('.history-count');
  const search = page.getByRole('searchbox', { name: 'Search subject or topic' });
  const clear = page.getByRole('button', { name: 'Clear all', exact: true });
  await search.fill(TAG);
  await expect(historyCount).toHaveText('1 match · 1 min');
  await expect(page.locator('.history-day li')).toHaveCount(1);
  await afterTwoFrames(page);

  await page.evaluate(expectedRows => {
    const count = document.querySelector('.history-count')!;
    const button = [...document.querySelectorAll('button')].find(node => node.textContent === 'Clear all')!;
    const longTasks: PerformanceEntry[] = [];
    const observer = PerformanceObserver.supportedEntryTypes.includes('longtask')
      ? new PerformanceObserver(list => longTasks.push(...list.getEntries()))
      : null;
    observer?.observe({ type: 'longtask' });
    (window as MeasurementWindow).historyClearMeasurement = new Promise<Sample>((resolve, reject) => {
      const watchdog = window.setTimeout(() => {
        observer?.disconnect();
        reject(new Error('Click or restored count not observed within 15 seconds'));
      }, 15_000);
      button.addEventListener('click', () => {
        const onClick = performance.now();
        const restoration = new MutationObserver(() => {
          if (count.textContent !== `${expectedRows} sessions`) return;
          restoration.disconnect();
          requestAnimationFrame(() => requestAnimationFrame(() => {
            const paintOpportunity = performance.now();
            // Allow the asynchronous Long Tasks report to arrive outside the measured interval.
            window.setTimeout(() => {
              window.clearTimeout(watchdog);
              if (observer) longTasks.push(...observer.takeRecords());
              observer?.disconnect();
              const overlap = longTasks.filter(entry =>
                entry.startTime < paintOpportunity && entry.startTime + entry.duration > onClick,
              );
              resolve({
                paintOpportunityMs: paintOpportunity - onClick,
                longestOverlapMs: observer ? Math.max(0, ...overlap.map(entry => entry.duration)) : null,
                rows: document.querySelectorAll('.history-day li').length,
              });
            }, 150);
          }));
        });
        restoration.observe(count, { childList: true, characterData: true, subtree: true });
      }, { capture: true, once: true });
    });
  }, rows);
  await clear.click();
  const sample = await page.evaluate(() => (window as MeasurementWindow).historyClearMeasurement!);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(page.locator('.history-day li')).toHaveCount(rows);
  // Check both ends still have an accessible action, not merely other DOM nodes.
  await expect(page.getByRole('button', { name: /^Edit / }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /^Edit / }).last()).toBeVisible();
  expect(sample.rows).toBe(rows);
  return sample;
}

async function runCase(browser: Browser, options: BrowserContextOptions, fixture: (typeof cases)[number]) {
  const context = await browser.newContext(options);
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    await observeErrors(page, errors);
    const client = await context.newCDPSession(page);
    await client.send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE });
    const raw = JSON.stringify({ ...SEED, theme: 'light', sessions: makeFixture(fixture.todayRows) });
    await page.clock.setFixedTime(NOW);
    await page.addInitScript(({ origin, data }) => {
      if (location.origin === origin && localStorage.getItem('tally.data') === null) localStorage.setItem('tally.data', data);
    }, { origin: options.baseURL, data: raw });
    await page.goto('/#/history');
    expect(page.viewportSize()).toEqual({ width: 320, height: 640 });
    expect(await page.evaluate(() => ({
      width: visualViewport?.width, ratio: devicePixelRatio, touch: navigator.maxTouchPoints,
      offset: new Date().getTimezoneOffset(),
    }))).toEqual({ width: 320, ratio: 1, touch: 1, offset: -330 });
    await expect(page.locator('.history-count')).toHaveText(`${fixture.rows} sessions`);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const sample = await measureClear(page, fixture.rows);
    await followTab(page, 'Dashboard');
    await expect(page.getByRole('progressbar', { name: 'Weekly goal progress' }))
      .toHaveAttribute('aria-valuetext', fixture.weekText);
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(raw);
    expect(errors, 'browser errors during measurement').toEqual([]);
    return sample;
  } finally {
    await context.close();
  }
}

test('opt-in: restore a filtered History on 320px Chromium without altering study bytes', async ({
  browser, browserName,
}, info) => {
  expect(browserName).toBe('chromium');
  // browser.newContext is manual so every sample has an independent localStorage.
  const { baseURL, viewport, hasTouch, isMobile, deviceScaleFactor, timezoneId,
    colorScheme, reducedMotion, userAgent, screen, locale } = info.project.use;
  const options: BrowserContextOptions = { baseURL, viewport, hasTouch, isMobile,
    deviceScaleFactor, timezoneId, colorScheme, reducedMotion, userAgent, screen, locale };
  const measurements: Record<string, Sample[]> = { control: [], dense: [] };
  console.log(JSON.stringify({
    browser: browser.version(),
    cpuRate: CPU_RATE,
    hostCPU: cpus()[0]?.model ?? 'unavailable',
    viewport: options.viewport,
    builds: distributionHashes('dist'),
  }));
  // Warm once per workload; five paired samples with alternating order for drift.
  for (let run = 0; run <= 5; run++) {
    for (const fixture of run % 2 === 0 ? cases : [...cases].reverse()) {
      const sample = await runCase(browser, options, fixture);
      if (run > 0) measurements[fixture.name]!.push(sample);
      console.log(JSON.stringify({ run, workload: fixture.name, ...sample }));
    }
  }
  for (const [workload, samples] of Object.entries(measurements)) {
    const latencies = samples.map(sample => sample.paintOpportunityMs).sort((a, b) => a - b);
    const longTasks = samples.flatMap(s => s.longestOverlapMs === null ? [] : [s.longestOverlapMs]);
    console.log(JSON.stringify({
      workload, medianMs: latencies[2], worstMs: latencies[4],
      longestOverlapMs: longTasks.length ? Math.max(...longTasks) : null,
    }));
  }
});
