import type { Page } from '@playwright/test';
import { historyH, sampleS } from '../fixtures/history';
import { expect, observeErrors, SEED, test } from './fixtures';

async function start(page: Page, sessions: typeof historyH) {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.addInitScript(data => {
    if (localStorage.getItem('tally.data') === null) localStorage.setItem('tally.data', data);
  }, JSON.stringify({ ...SEED, sessions }));
  await page.goto('/#/history');
}

async function navigate(page: Page, name: 'Dashboard' | 'History') {
  await page.getByRole('navigation').getByRole('link', { name }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('discarding a History edit on navigation leaves Dashboard Add session blank', async ({ page }) => {
  await start(page, sampleS);
  await page.getByRole('button', { name: /^Edit Maths/ }).click();
  await page.getByRole('dialog').getByLabel('Minutes studied').fill('90');
  await page.evaluate(() => { location.hash = '#/dashboard'; });
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Add session' }).getByLabel('Subject')).toHaveValue('');
});

test('DT-01: midnight drops the oldest session from the week', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-16T23:59:00+05:30') });
  const sessions = [{ ...historyH[0]!, studyDate: '2026-12-10', confidence: 1 }];
  await page.addInitScript(data => localStorage.setItem('tally.data', JSON.stringify(data)), { ...SEED, sessions });
  await page.goto('/#/dashboard');
  const progress = page.getByRole('progressbar');
  await expect(progress).toHaveAttribute('aria-valuenow', '60');
  await page.clock.fastForward(120_000);
  await expect(progress).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByText('11–17 Dec 2026 · Last 7 days')).toBeVisible();
});

async function editGoal(page: Page, hours: string) {
  await page.getByRole('button', { name: 'Edit goal' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit weekly goal' });
  await dialog.getByLabel('Hours').fill(hours);
  return dialog;
}

test('a saved goal survives a History edit and a full reload without losing other sessions', async ({ page }) => {
  await start(page, sampleS);
  await navigate(page, 'Dashboard');
  const dialog = await editGoal(page, '7.5');
  await dialog.getByRole('button', { name: 'Save goal' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '40% · 3 h of 7 h 30 min');
  await navigate(page, 'History');
  await editMaths(page);
  await navigate(page, 'Dashboard');
  await page.reload();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '46% · 3 h 30 min of 7 h 30 min');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!));
  expect(saved.goalMinutes).toBe(450);
  expect(saved.sessions).toEqual([{ ...sampleS[0], minutes: 90 }, ...sampleS.slice(1)]);
});

test('a stale goal draft cannot overwrite a newer save from another tab', async ({ page, context, problems }) => {
  await start(page, sampleS);
  await navigate(page, 'Dashboard');
  const draft = await editGoal(page, '5');
  const other = await context.newPage();
  await observeErrors(other, problems);
  await other.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await other.goto('/#/dashboard');
  const newer = await editGoal(other, '6');
  await newer.getByRole('button', { name: 'Save goal' }).click();
  await expect(newer).toBeHidden();
  await other.close();
  await page.bringToFront();
  await draft.getByRole('button', { name: 'Save goal' }).click();
  await expect(draft.getByRole('alert')).toContainText('could not be saved');
  await expect(draft.getByLabel('Hours')).toHaveValue('5');
  await page.reload();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '50% · 3 h of 6 h');
});

async function editMaths(page: Page, moveToScience = false) {
  await page.getByRole('button', { name: /^Edit Maths/ }).first().click();
  const form = page.getByRole('dialog', { name: 'Edit session' });
  if (moveToScience) await form.getByLabel('Subject').fill('Science');
  await form.getByLabel('Minutes studied').fill('90');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(form).toBeHidden();
}

test('F3-13: editing sample Maths updates progress and shortfall', async ({ page }) => {
  await start(page, sampleS);
  await editMaths(page);
  await navigate(page, 'Dashboard');
  const main = page.getByRole('main');
  await expect(main).toContainText('3 h 30 min');
  await expect(main).toContainText('35%');
  await expect(main).toContainText('6 h 30 min');
});
