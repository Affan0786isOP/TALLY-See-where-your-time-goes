import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { dashboardExample, maxWeek } from '../fixtures/dashboard';
import { SEED, expect, test } from './fixtures';

const NOW = new Date('2026-12-16T12:00:00+05:30');

async function start(page: Page, sessions: Session[] = dashboardExample, opts: { goal?: number; theme?: string; raw?: string; blockWrites?: boolean } = {}) {
  await page.clock.setFixedTime(NOW);
  const value = opts.raw ?? JSON.stringify({ ...SEED, goalMinutes: opts.goal ?? 600, theme: opts.theme ?? 'light', sessions });
  await page.addInitScript(
    ([key, v, block]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, v);
      if (block) Storage.prototype.setItem = () => { throw new DOMException('quota', 'QuotaExceededError'); };
    },
    ['tally.data', value, opts.blockWrites ?? false] as const,
  );
  await page.goto('/#/dashboard');
}
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!));
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const main = (page: Page) => page.getByRole('main');
const bar = (page: Page) => main(page).getByRole('progressbar', { name: 'Weekly goal progress' });

async function setGoal(page: Page, hours: string, minutes = '') {
  await page.getByRole('button', { name: 'Edit goal' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit weekly goal' });
  await dialog.getByLabel('Hours').fill(hours);
  await dialog.getByLabel('Minutes').fill(minutes);
  return dialog;
}

test('4.1 A: the confidence cue sits beside progress on laptop and below it on phone', async ({ page, isMobile }) => {
  await start(page);
  const goal = (await page.getByRole('region', { name: 'Your week' }).boundingBox())!;
  const cue = (await page.getByRole('region', { name: 'Weakest subject' }).boundingBox())!;
  if (isMobile) {
    expect(cue.y).toBeGreaterThanOrEqual(goal.y + goal.height);
    const dock = (await page.locator('.dock').boundingBox())!;
    expect(cue.y + cue.height).toBeLessThanOrEqual(dock.y);
  } else {
    expect(cue.x).toBeGreaterThanOrEqual(goal.x + goal.width);
    expect(cue.y).toBeCloseTo(goal.y, 0);
  }
});

test('shows the week, goal progress and subjects from the stored sessions', async ({ page }) => {
  await start(page);
  await expect(page).toHaveTitle('Dashboard · Tally');
  await expect(main(page).getByText('10–16 Dec 2026 · Last 7 days')).toBeVisible();
  await expect(bar(page)).toHaveAttribute('aria-valuenow', '180');
  await expect(bar(page)).toHaveAttribute('aria-valuetext', '30% · 3 h of 10 h');
  await expect(main(page).getByText("You're 7 hours short of this week's target.", { exact: true })).toBeVisible();
  await expect(main(page).locator('details.subject-row > summary').first()).toBeVisible();
});

test('subject rows open natively and list seven days as text', async ({ page }) => {
  await start(page);
  const first = main(page).locator('details.subject-row').first();
  await expect(main(page).locator('.daily li')).toHaveCount(0);
  await first.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('open', '');
  await expect(first.locator('.daily li')).toHaveCount(7);
  await page.keyboard.press('Space');
  await expect(first).not.toHaveAttribute('open', '');
  await expect(first.locator('.daily li')).toHaveCount(0);
});

test('F5-11: saving a goal persists it across reload and leaves sessions untouched', async ({ page }) => {
  await start(page);
  const dialog = await setGoal(page, '5');
  await dialog.getByRole('button', { name: 'Save goal' }).click();
  await expect(dialog).toBeHidden();
  await expect(main(page).getByText('60%', { exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Weekly goal saved · 5 h');
  await expect(page.getByRole('button', { name: 'Edit goal' })).toBeFocused();
  const data = await stored(page);
  expect(data.goalMinutes).toBe(300);
  expect(data.sessions).toHaveLength(dashboardExample.length);
  await page.reload();
  await expect(bar(page)).toHaveAttribute('aria-valuetext', '60% · 3 h of 5 h');
});

test('rejects an invalid goal, keeps the dialog and stores nothing', async ({ page }) => {
  await start(page);
  const dialog = await setGoal(page, '0');
  await dialog.getByRole('button', { name: 'Save goal' }).click();
  await expect(dialog.getByText('Enter a weekly goal from 1 minute to 168 hours.')).toBeVisible();
  await expect(dialog.getByLabel('Hours')).toBeFocused();
  expect((await stored(page)).goalMinutes).toBe(600);
});

test('a failed write keeps the old goal and the entry', async ({ page }) => {
  await start(page, dashboardExample, { blockWrites: true });
  const dialog = await setGoal(page, '5');
  await dialog.getByRole('button', { name: 'Save goal' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Your goal could not be saved.');
  await expect(dialog.getByLabel('Hours')).toHaveValue('5');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(bar(page)).toHaveAttribute('aria-valuetext', '30% · 3 h of 10 h');
});

test('Escape closes a clean editor; a dirty one asks first; focus returns', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Edit goal' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Edit goal' })).toBeFocused();
  await setGoal(page, '5');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.getByLabel('Hours')).toHaveValue('5');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect((await stored(page)).goalMinutes).toBe(600);
});

test('DT-01: the week rolls over at midnight without a reload', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-16T23:59:55+05:30') });
  await page.addInitScript(
    ([key, v]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, v); },
    ['tally.data', JSON.stringify({ ...SEED, theme: 'light', sessions: dashboardExample })] as const,
  );
  await page.goto('/#/dashboard');
  await expect(main(page).getByText('10–16 Dec 2026 · Last 7 days')).toBeVisible();
  await page.clock.fastForward(10_000);
  await expect(main(page).getByText('11–17 Dec 2026 · Last 7 days')).toBeVisible();
});

test('MOB-09: an extreme ratio stays readable and the bar stays capped', async ({ page }) => {
  await start(page, maxWeek, { goal: 1 });
  await expect(main(page).getByText('1,008,000%')).toBeVisible();
  await expect(bar(page)).toHaveAttribute('aria-valuenow', '1');
  await expect(bar(page)).toHaveAttribute('aria-valuetext', /^1,008,000%/);
  expect(await bar(page).locator('.progress-fill').evaluate(el => (el as HTMLElement).style.width)).toBe('100%');
  expect(await noOverflow(page)).toBe(true);
});

test('an empty week points to the first session without empty analytics (F5-23)', async ({ page }) => {
  await start(page, []);
  await expect(main(page).getByText('Log your first session to see your progress.')).toBeVisible();
  await expect(main(page).getByRole('region', { name: 'Weakest subject' })).toHaveCount(0);
});

test('unreadable saved data shows the unavailable state, not zero progress', async ({ page }) => {
  await start(page, [], { raw: '{not json' });
  await expect(main(page).getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeVisible();
  await expect(main(page).getByRole('progressbar')).toHaveCount(0);
});

test('phone: no horizontal scroll, 44px targets, Add session reachable and goal editor is a sheet', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'phone only');
  await start(page, maxWeek, { goal: 1 });
  expect(await noOverflow(page)).toBe(true);
  await expect(page.getByRole('button', { name: 'Add session' })).toBeInViewport();
  for (const target of [page.getByRole('button', { name: 'Edit goal' }), main(page).locator('details.subject-row > summary').first()]) {
    const box = (await target.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole('button', { name: 'Edit goal' }).click();
  const box = (await page.getByRole('dialog', { name: 'Edit weekly goal' }).boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 1);
  expect(await noOverflow(page)).toBe(true);
});

for (const theme of ['light', 'dark']) {
  test(`axe: Dashboard and goal dialog have no violations in ${theme}`, async ({ page }) => {
    await start(page, dashboardExample, { theme });
    await main(page).locator('details.subject-row > summary').first().click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole('button', { name: 'Edit goal' }).click();
    await expect(page.getByRole('dialog', { name: 'Edit weekly goal' })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
