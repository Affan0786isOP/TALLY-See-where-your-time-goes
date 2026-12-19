import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { fourDue } from '../fixtures/reminders';
import { historyH, sampleS } from '../fixtures/history';
import { expect, SEED, test, followTab } from './fixtures';

async function start(page: Page, sessions: Session[], theme = 'light') {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.addInitScript(data => {
    if (localStorage.getItem('tally.data') === null) localStorage.setItem('tally.data', data);
  }, JSON.stringify({ ...SEED, theme, sessions }));
  await page.goto('/#/dashboard');
}

const scienceDue = "You haven't studied Science for 3 days. Time to revise it!";
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

async function addSession(page: Page, subject: string, minutes: string, confidence: string, date?: string) {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  const form = page.getByRole('dialog', { name: 'Add session' });
  await form.getByLabel('Subject').fill(subject);
  await form.getByLabel('Minutes studied').fill(minutes);
  if (date) await form.getByLabel('Study date').fill(date);
  await form.getByRole('radio', { name: confidence, exact: true }).check({ force: true });
  await form.getByRole('button', { name: 'Save session' }).click();
  return form;
}

test('UX-03 / MOB-F6: sample S warns about Science; logging Science today clears it, deleting brings it back', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await start(page, sampleS);
  const main = page.getByRole('main');
  const week = page.getByRole('region', { name: 'Your week' });
  await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '180');
  await expect(week).toContainText('30%');
  await expect(week).toContainText("You're 7 hours short of this week's target.");
  await expect(main.getByRole('region', { name: 'Time to revise' })).toContainText(scienceDue);
  await expect(main.getByRole('region', { name: 'Weakest subject' })).toContainText(/Science.*1\/5/);
  expect(await noOverflow(page)).toBe(true);

  await addSession(page, 'Science', '30', '4');
  await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '210');
  await expect(week).toContainText("You're 6 h 30 min short of this week's target.");
  await expect(main).not.toContainText(scienceDue);
  await expect(main.getByRole('region', { name: 'Time to revise' })).toContainText('No revision due');
  expect(await noOverflow(page)).toBe(true);

  await followTab(page, 'History');
  await page.getByRole('button', { name: /^More actions for Science/ }).first().click();
  await page.getByRole('button', { name: 'Delete session' }).click();
  await page.getByRole('dialog', { name: 'Delete this session?' }).getByRole('button', { name: 'Delete session' }).click();
  await followTab(page, 'Dashboard');
  await expect(main).toContainText(scienceDue);
  await expect(week).toContainText("You're 7 hours short of this week's target.");
});

test('F6-11: four overdue subjects, longest gap first, all visible with no cap or dismissal', async ({ page }) => {
  await start(page, fourDue);
  const region = page.getByRole('region', { name: 'Time to revise' });
  await expect(region.locator('.focus')).toHaveText("You haven't studied Maths for 6 days. Time to revise it!");
  await expect(region.locator('li')).toHaveText([
    "You haven't studied English for 5 days. Time to revise it!",
    "You haven't studied Science for 4 days. Time to revise it!",
    "You haven't studied Art for 3 days. Time to revise it!",
  ]);
  // A single log action is allowed; there is still no dismissal or cap control.
  await expect(region.getByRole('button')).toHaveCount(1);
  await expect(region.getByRole('button', { name: 'Log study for Maths', exact: true })).toBeVisible();
  await expect(region).not.toContainText(/more/i);
  expect(await noOverflow(page)).toBe(true);
});

test('UX-19 / F5-23: fresh state invites a first session; 45 minutes leaves 9 h 15 min', async ({ page }) => {
  await start(page, []);
  const main = page.getByRole('main');
  await expect(main).toContainText("You're 10 hours short of this week's target.");
  await expect(main.getByRole('region', { name: 'Time to revise' })).toContainText('Your first session');
  await expect(main.getByRole('region', { name: 'Weakest subject' })).toContainText('Insufficient data');
  await expect(main).not.toContainText("haven't studied");
  await addSession(page, 'Maths', '45', '3');
  await expect(main).toContainText("You're 9 h 15 min short of this week's target.");
  await expect(main).not.toContainText("haven't studied");
  await expect(main.getByRole('region', { name: 'Time to revise' })).toContainText('No revision due');
});

test('SEC-03: a markup-like subject stays literal in the chart, confidence, alert and filter', async ({ page, isMobile }) => {
  const session: Session = { ...historyH[0]!, subject: '<b>Maths</b>', studyDate: '2026-12-13', confidence: 1 };
  await start(page, [session]);
  const main = page.getByRole('main');
  await expect(main.getByRole('region', { name: 'Time to revise' })).toContainText("You haven't studied <b>Maths</b> for 3 days.");
  await expect(main.getByRole('region', { name: 'Weakest subject' })).toContainText('<b>Maths</b>');
  await expect(main.locator('summary').first()).toContainText('<b>Maths</b>');
  await expect(main.locator('b')).toHaveCount(0);
  await followTab(page, 'History');
  if (isMobile) await page.getByRole('button', { name: /^Filters/ }).click();
  const subject = page.getByRole('combobox', { name: 'Subject' });
  await subject.selectOption({ label: session.subject });
  await expect(subject.locator('option:checked')).toHaveText(session.subject);
  await expect(subject.locator('b')).toHaveCount(0);
});

test('the announcer is silent at load, then says one polite message after a change', async ({ page }) => {
  await start(page, sampleS);
  const main = page.getByRole('main');
  const live = main.getByTestId('dashboard-feedback-announcement');
  await expect(live).toHaveCount(1);
  await expect(live).toBeEmpty();
  await addSession(page, 'Science', '30', '4');
  await expect(live).toHaveText(/^Updated: You're 6 h 30 min short of this week's target\. No revision due$/);
});

for (const theme of ['light', 'dark']) {
  test(`axe: reminders and goal feedback pass in ${theme} theme`, async ({ page }) => {
    await start(page, fourDue, theme);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations).toEqual([]);
  });
}
