import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, chromium, expect, test } from '@playwright/test';
import { getChromiumLaunchOptions } from '../../playwright.config';
import { restartSessions } from '../fixtures/history';
import { observeErrors, SEED } from './fixtures';

test('F2-05: a full browser restart preserves saved sessions and goal', async ({ baseURL }, info) => {
  // Two cold launches and complete profile shutdowns share one test deadline.
  test.slow();
  const profile = await mkdtemp(join(tmpdir(), 'tally-history-'));
  const problems: string[] = [];
  const { viewport, isMobile, hasTouch, timezoneId } = info.project.use;
  const launch = () => chromium.launchPersistentContext(profile, {
    ...getChromiumLaunchOptions(), baseURL, viewport, isMobile, hasTouch, timezoneId,
  });
  let context: BrowserContext | undefined;
  try {
    context = await launch();
    const page = context.pages()[0] ?? await context.newPage();
    await observeErrors(page, problems);
    await page.clock.setFixedTime(new Date('2026-12-16T09:00:00+05:30'));
    await page.goto('/#/history');
    // Only the goal is seeded. Both records must come through the actual save path.
    await page.evaluate(seed => localStorage.setItem('tally.data', JSON.stringify(seed)), {
      ...SEED, goalMinutes: 480,
    });
    await page.reload();
    for (const session of [...restartSessions].reverse()) {
      await page.clock.setFixedTime(new Date(session.createdAt));
      await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
      const form = page.getByRole('dialog', { name: 'Add session' });
      await form.getByLabel('Subject').fill(session.subject);
      await form.getByLabel('Minutes studied').fill(String(session.minutes));
      await form.getByRole('radio', { name: String(session.confidence), exact: true }).check({ force: true });
      await form.getByRole('button', { name: 'Save session' }).click();
      await expect(form).toBeHidden();
    }
    const saved = await page.evaluate(() => localStorage.getItem('tally.data'));
    expect(JSON.parse(saved!)).toMatchObject({
      goalMinutes: 480,
      sessions: [...restartSessions].reverse().map(({ subject, minutes, studyDate, createdAt }) =>
        ({ subject, minutes, studyDate, createdAt, id: expect.any(String) })),
    });
    await context.close();
    context = await launch();
    const reopened = context.pages()[0] ?? await context.newPage();
    await observeErrors(reopened, problems);
    await reopened.clock.setFixedTime(new Date('2026-12-16T15:00:00+05:30'));
    await reopened.goto('/#/history');
    expect(await reopened.evaluate(() => localStorage.getItem('tally.data'))).toBe(saved);
    await expect(reopened.getByRole('main')).toContainText(/Maths[\s\S]*Science/);
    await reopened.getByRole('button', { name: 'Add session', exact: true }).first().click();
    await expect(reopened.getByRole('dialog')).toContainText('This week · 1 h 30 min of 8 h');
    expect(problems).toEqual([]);
  } finally {
    try {
      await context?.close();
    } finally {
      await rm(profile, { recursive: true, force: true, maxRetries: 3 });
    }
  }
});
