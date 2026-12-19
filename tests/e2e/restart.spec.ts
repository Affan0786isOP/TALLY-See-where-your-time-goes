import { checkInterruptedReset, interruptReset, selectSample } from './profileCrashFixture';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, chromium, expect, test as base } from '@playwright/test';
import { getChromiumLaunchOptions } from '../../playwright.config';
import { restartSessions } from '../fixtures/history';
import { followTab, observeErrors, SEED } from './fixtures';

const test = base.extend<{ openProfile: () => Promise<Page> }>({
  openProfile: async ({ baseURL }, use, info) => {
    // Each call closes Chromium completely before launching with the same profile.
    info.slow();
    const profile = await mkdtemp(join(tmpdir(), 'tally-history-'));
    const problems: string[] = [];
    const { viewport, isMobile, hasTouch, timezoneId } = info.project.use;
    const launch = () => chromium.launchPersistentContext(profile, {
      ...getChromiumLaunchOptions(), baseURL, viewport, isMobile, hasTouch, timezoneId,
    });
    let context: BrowserContext | undefined;
    try {
      await use(async () => {
        await context?.close();
        context = await launch();
        const page = context.pages()[0] ?? await context.newPage();
        await observeErrors(page, problems);
        await page.clock.setFixedTime(new Date('2026-12-16T09:00:00+05:30'));
        await page.goto('/#/history');
        return page;
      });
      expect(problems).toEqual([]);
    } finally {
      try {
        await (context as BrowserContext | undefined)?.close();
      } finally {
        await rm(profile, { recursive: true, force: true, maxRetries: 3 });
      }
    }
  },
});

test('selected profile survives a full browser restart without overwriting its original', async ({ openProfile }) => {
  const first = await openProfile();
  await first.goto('/#/dashboard');
  await first.getByRole('button', { name: 'Load sample data' }).click();
  const raw = await first.evaluate(() => localStorage.getItem('tally.data'));
  expect(raw).toBeTruthy();
  await first.getByRole('button', { name: 'Local profiles', exact: true }).click();
  await first.getByRole('button', { name: 'Review local copy' }).click();
  await first.getByRole('button', { name: 'Create separate copy' }).click();
  await first.getByRole('button', { name: 'Use separate profile' }).click();
  await expect(first.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  const profile = await first.evaluate(() => localStorage.getItem('tally.profile.selected'));
  expect(profile).toBeTruthy();
  await first.getByRole('button', { name: 'Edit goal' }).click();
  const dialog = first.getByRole('dialog');
  await dialog.getByLabel('Hours').fill('5');
  await dialog.getByRole('button', { name: 'Save goal' }).click();
  await expect(dialog).toBeHidden();

  const returned = await openProfile();
  await expect(returned.getByRole('listitem').filter({ hasText: 'Science' })).toContainText('Motion');
  await expect(returned.getByRole('main').getByRole('listitem')).toHaveCount(3);
  await returned.goto('/#/dashboard');
  await expect(returned.getByRole('region', { name: 'Your week' })).toContainText('60%');
  expect(await returned.evaluate(() => localStorage.getItem('tally.profile.selected'))).toBe(profile);
  expect(await returned.evaluate(() => localStorage.getItem('tally.data'))).toBe(raw);
});

test('F2-05: a full browser restart preserves saved sessions and goal', async ({ openProfile }) => {
  const page = await openProfile();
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
  const reopened = await openProfile();
  expect(await reopened.evaluate(() => localStorage.getItem('tally.data'))).toBe(saved);
  await expect(reopened.getByRole('main')).toContainText(/Maths[\s\S]*Science/);
  await reopened.getByRole('button', { name: 'Add session', exact: true }).first().click();
  await expect(reopened.getByRole('dialog')).toContainText('This week · 1 h 30 min of 8 h');
});

test('F3-11: a moved session keeps its identity after a full browser restart', async ({ openProfile }) => {
  const page = await openProfile();
  const original = { ...restartSessions[0]!, minutes: 45 };
  await page.evaluate(seed => localStorage.setItem('tally.data', JSON.stringify(seed)), {
    ...SEED, sessions: [original],
  });
  await page.reload();
  await page.getByRole('button', { name: /more actions/i }).click();
  await page.getByText('Edit session', { exact: true }).click();
  const form = page.getByRole('dialog', { name: /edit session/i });
  await form.getByLabel('Minutes studied').fill('60');
  await form.getByLabel('Study date').fill('2026-12-15');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(form).toBeHidden();

  const reopened = await openProfile();
  const saved = await reopened.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!));
  expect(saved.sessions).toEqual([{ ...original, studyDate: '2026-12-15', minutes: 60 }]);
  await expect(reopened.getByRole('main').locator('time')).toHaveAttribute('datetime', '2026-12-15');
  await expect(reopened.getByRole('listitem')).toContainText('60 min');
});

test('F2-07: deleting the last session survives a full browser restart', async ({ openProfile }) => {
  const page = await openProfile();
  await page.evaluate(seed => localStorage.setItem('tally.data', JSON.stringify(seed)), {
    ...SEED, sessions: restartSessions.slice(0, 1), goalMinutes: 480,
  });
  await page.reload();
  await page.getByRole('button', { name: /more actions/i }).click();
  await page.getByText('Delete session', { exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^delete/i }).click();
  await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
  const reopened = await openProfile();
  await expect(reopened.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
  expect(await reopened.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!)))
    .toMatchObject({ sessions: [], goalMinutes: 480 });
});

for (const boundary of ['before commit', 'before readback'] as const) {
  test('full Chromium crash during reset ' + boundary, async ({ openProfile }) => {
    const raw = await selectSample(await openProfile());
    // A clean restart first isolates the reset from any pending profile selection.
    const page = await openProfile();
    await page.goto('/#/dashboard');
    await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
    const client = await interruptReset(page, boundary);
    const closed = page.context().waitForEvent('close');
    // This browser is launched by openProfile with a fresh disposable directory.
    void client.send('Browser.crash').catch(() => {});
    await closed;
    await checkInterruptedReset(await openProfile(), boundary, raw);
  });
}

test('a paused countdown survives browser restarts and elapsed recovery leaves History unchanged', async ({ openProfile }) => {
  const first = await openProfile();
  const raw = await selectSample(first);
  await followTab(first, 'Focus');
  await first.getByLabel('Duration (minutes)').fill('5');
  const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
  await button(first, 'Start').click();
  await button(first, 'Pause').click();
  await expect(button(first, 'Resume')).toBeVisible();

  const paused = await openProfile();
  await paused.clock.setFixedTime(new Date('2026-12-16T10:00:00+05:30'));
  await paused.reload();
  await followTab(paused, 'Focus');
  await button(paused, 'Resume').click();
  await expect(button(paused, 'Pause')).toBeVisible();

  const finished = await openProfile();
  await finished.clock.setFixedTime(new Date('2026-12-16T10:10:00+05:30'));
  await finished.reload();
  await expect(finished.getByRole('main').getByRole('listitem')).toHaveCount(3);
  await finished.getByRole('link', { name: /Review Focus/ }).click();
  await button(finished, 'Review').click();
  await expect(finished.getByRole('heading', { name: /review/i }).last()).toBeVisible();
  await expect(finished.getByText(/\(recovered\)/)).toBeVisible();
  await expect(finished.getByText(/300 sec .*5 min proposed/)).toBeVisible();
  await finished.getByLabel('Subject', { exact: true }).fill('Draft subject');
  await button(finished, 'Keep draft').click();
  await expect(finished.getByText('Draft saved. History is unchanged.').first()).toBeVisible();
  const reopened = await openProfile();
  await expect(reopened.getByRole('link', { name: /Review Focus/ })).toBeVisible();
  await expect(reopened.getByRole('main').getByRole('listitem')).toHaveCount(3);
  await reopened.getByRole('link', { name: /Review Focus/ }).click();
  await button(reopened, 'Review').click();
  await expect(reopened.getByLabel('Subject', { exact: true })).toHaveValue('Draft subject');
  expect(await reopened.evaluate(() => localStorage.getItem('tally.data'))).toBe(raw);
});
