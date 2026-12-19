import type { Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { sampleS } from '../fixtures/history';
import { fourDue } from '../fixtures/reminders';
import { expect, observeErrors, SEED, test } from './fixtures';

const RAW = 'tally.data';
const CLOCK = new Date('2026-12-16T12:00:00+05:30');
const readRaw = (page: Page) => page.evaluate((key) => localStorage.getItem(key), RAW);
const revision = (page: Page) => page.getByRole('region', { name: 'Time to revise' });
const scienceAction = (page: Page) => revision(page).getByRole('button', { name: 'Log study for Science', exact: true });
const editor = (page: Page) => page.getByRole('dialog', { name: 'Add session' });
const ordinaryAction = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Add session', exact: true });
const scienceReminder = "You haven't studied Science for 3 days. Time to revise it!";

async function open(page: Page, sessions = sampleS) {
  await page.clock.setFixedTime(CLOCK);
  await page.addInitScript(({ key, value }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  }, { key: RAW, value: JSON.stringify({ ...SEED, theme: 'light', sessions }) });
  await page.goto('/#/dashboard');
}

function savedRows(raw: string | null): Session[] {
  if (raw === null) throw new Error('Expected the synthetic store');
  return (JSON.parse(raw) as { sessions: Session[] }).sessions;
}

async function fillDurationAndConfidence(form: ReturnType<typeof editor>, minutes = '30') {
  await form.getByLabel('Minutes studied').fill(minutes);
  await form.getByRole('radio', { name: '4', exact: true }).press('Space');
}

test('opens a pristine Science draft using the keyboard, returns focus on cancel, and only changes progress on Save', async ({ page }) => {
  await open(page);
  const initial = await readRaw(page);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '30% · 3 h of 10 h');
  await expect(revision(page)).toContainText(scienceReminder);
  await expect(page.getByRole('region', { name: 'Weakest subject' })).toContainText(/Science.*1\/5/);

  const cta = scienceAction(page);
  await cta.press('Enter');
  const form = editor(page);
  await expect(form.getByLabel('Subject')).toHaveValue('Science');
  await expect(form.getByLabel('Subject')).toBeFocused();
  await expect(form.getByLabel('Topic (optional)')).toHaveValue('');
  await expect(form.getByLabel('Minutes studied')).toHaveValue('');
  await expect(form.getByLabel('Study date')).toHaveValue('2026-12-16');
  await expect(form.getByRole('radio', { checked: true })).toHaveCount(0);
  expect(await readRaw(page)).toBe(initial);
  await page.keyboard.press('Escape');
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: /Discard/ })).toHaveCount(0);
  await expect(cta).toBeFocused();
  expect(await readRaw(page)).toBe(initial);

  await ordinaryAction(page).press('Enter');
  await expect(form.getByLabel('Subject')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(form).toHaveCount(0);
  expect(await readRaw(page)).toBe(initial);

  await cta.press('Enter');
  await fillDurationAndConfidence(form);
  expect(await readRaw(page)).toBe(initial);
  await form.getByRole('button', { name: 'Save session' }).press('Enter');
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '210');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '35% · 3 h 30 min of 10 h');
  await expect(revision(page)).toContainText('No revision due');
  await expect(cta).toHaveCount(0);
  await expect(revision(page).getByRole('heading', { name: 'Time to revise' })).toBeFocused();
  await expect(page.getByRole('region', { name: 'Weakest subject' })).toContainText(/Science.*1\/5/);
  const rows = savedRows(await readRaw(page));
  expect(rows).toHaveLength(4);
  expect(rows.find(row => row.id === sampleS[2]!.id)).toEqual(sampleS[2]);
  expect(rows.filter(row => row.subject === 'Science' && row.studyDate === '2026-12-16')).toMatchObject([
    { subject: 'Science', minutes: 30, confidence: 4 },
  ]);
});

test('allows changing the prefilled subject without clearing Science or recycling its prefill', async ({ page }) => {
  await open(page);
  await scienceAction(page).press('Enter');
  const form = editor(page);
  await form.getByLabel('Subject').fill('Geography');
  await fillDurationAndConfidence(form);
  await form.getByRole('button', { name: 'Save session' }).press('Enter');
  await expect(form).toHaveCount(0);
  await expect(revision(page)).toContainText(scienceReminder);
  await expect(scienceAction(page)).toBeFocused();
  const rows = savedRows(await readRaw(page));
  expect(rows.filter(row => row.subject === 'Science')).toEqual([sampleS[2]]);
  expect(rows.some(row => row.subject === 'Geography' && row.minutes === 30)).toBe(true);
  await ordinaryAction(page).press('Enter');
  await expect(form.getByLabel('Subject')).toHaveValue('');
});

test('has one action for the top existing reminder, keeping the other overdue entries in order', async ({ page }) => {
  await open(page, fourDue);
  await expect(revision(page).getByRole('button', { name: 'Log study for Maths', exact: true })).toBeVisible();
  await expect(revision(page).getByRole('button', { name: /^Log study for / })).toHaveCount(1);
  await expect(revision(page).locator('.due-list li')).toHaveText([
    "You haven't studied English for 5 days. Time to revise it!",
    "You haven't studied Science for 4 days. Time to revise it!",
    "You haven't studied Art for 3 days. Time to revise it!",
  ]);
});

test('an observed real peer change hides the CTA, preserves the open draft, and refuses the save', async ({ page, problems }) => {
  await open(page);
  await scienceAction(page).press('Enter');
  const draft = editor(page);
  await draft.getByLabel('Topic (optional)').fill('Keep these fictional notes');
  await fillDurationAndConfidence(draft);
  const prior = await readRaw(page);

  const peer = await page.context().newPage();
  await observeErrors(peer, problems);
  await peer.clock.setFixedTime(CLOCK);
  await peer.goto('/#/dashboard');
  await ordinaryAction(peer).press('Enter');
  const other = editor(peer);
  await other.getByLabel('Subject').fill('Peer English');
  await fillDurationAndConfidence(other, '15');
  await other.getByRole('button', { name: 'Save session' }).press('Enter');
  await expect(other).toHaveCount(0);
  const latest = await readRaw(peer);
  expect(latest).not.toBe(prior);
  await expect(draft.getByText(/Saved data changed in another tab/)).toBeVisible();
  await expect(page.locator('#log-revision')).toHaveCount(0);
  await draft.getByRole('button', { name: 'Save session' }).press('Enter');
  await expect(draft.getByRole('alert')).toContainText('Your session could not be saved.');
  await expect(draft.getByLabel('Subject')).toHaveValue('Science');
  await expect(draft.getByLabel('Topic (optional)')).toHaveValue('Keep these fictional notes');
  await expect(draft.getByLabel('Minutes studied')).toHaveValue('30');
  await expect(page.getByText(/^Session saved/)).toHaveCount(0);
  expect(await readRaw(peer)).toBe(latest);
});
