import { openData } from './openData';
import type { Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { expect, followTab, SEED, test } from './fixtures';

const science: Session = {
  id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-15', createdAt: 1,
  subject: 'Science', topic: 'Cells', minutes: 30, confidence: 4,
};
const invalid = { ...science, id: '00000000-0000-4000-8000-000000000002', subject: 'Maths', minutes: 0 };
const partialCopy = /Some saved sessions could not be recovered\./;
const main = (page: Page) => page.getByRole('main');
const csvButton = (page: Page) => main(page).getByRole('button', { name: /as CSV/ });

async function start(page: Page, raw: string) {
  await page.clock.setFixedTime(new Date('2026-12-19T00:02:03+05:30'));
  await page.addInitScript(value => localStorage.setItem('tally.data', value), raw);
  await page.goto('/#/dashboard');
}

test('partial recovery scopes the retained numbers and matching rows without changing data or enabling CSV or the revision shortcut', async ({ page }) => {
  const source = JSON.stringify({ ...SEED, sessions: [science, invalid] });
  await start(page, source);
  await expect(page.getByRole('status')).toContainText('1 recovered, 1 skipped');
  await expect(page.getByRole('status')).not.toContainText(partialCopy);
  await expect(main(page).getByText(/Progress and summaries use only recovered sessions/)).toBeVisible();
  await expect(main(page).getByRole('progressbar', { name: 'Weekly goal progress' })).toHaveAttribute(
    'aria-valuetext', '5% · 30 min of 10 h',
  );
  await expect(main(page).getByRole('region', { name: 'Weakest subject' })).toContainText('Lowest confidence · Recovered sessions');
  await expect(main(page).getByRole('region', { name: 'Weakest subject' })).not.toContainText('All time');
  await expect(main(page).getByRole('region', { name: 'Time to revise' })).toContainText('Science');
  await expect(main(page).getByRole('button', { name: 'Log study for Science' })).toHaveCount(0);
  await expect(main(page).getByText(/CSV export is unavailable/)).toBeVisible();
  await expect(csvButton(page)).toHaveCount(0);
  const before = await page.evaluate(() => ({ ...localStorage }));
  expect(before).toEqual({
    'tally.data': JSON.stringify({ ...SEED, sessions: [science] }),
    'tally.recovery': source,
  });

  await followTab(page, 'History');
  await expect(main(page).getByText(/Only recovered sessions are shown/)).toBeVisible();
  await expect(main(page).getByText('1 recovered session', { exact: true })).toBeVisible();
  await expect(main(page).getByRole('listitem')).toHaveCount(1);
  await expect(main(page).getByText(/CSV export is unavailable/)).toBeVisible();
  await expect(csvButton(page)).toHaveCount(0);
  const search = main(page).getByRole('searchbox');
  await search.fill('Science');
  await expect(main(page).getByText('1 matching recovered session · 30 min')).toBeVisible();
  await search.fill('Maths');
  await expect(main(page).getByText('0 matching recovered sessions · 0 min')).toBeVisible();
  await expect(main(page).getByText('No matching recovered sessions. Try another subject or date range.')).toBeVisible();
  await followTab(page, 'Dashboard');
  await expect(main(page).getByText(partialCopy)).toHaveCount(1);
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(before);
});

for (const [name, raw] of [
  ['complete records', JSON.stringify({ ...SEED, sessions: [science] })],
  ['unreadable exams only', JSON.stringify({ ...SEED, sessions: [science], exams: 'bad exam data' })],
  ['unreadable sessions with no retained rows', '{invalid JSON'],
] as const) {
  test(`${name} do not receive partial recovery wording`, async ({ page }) => {
    await start(page, raw);
    await expect(main(page).getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(main(page).getByText(partialCopy)).toHaveCount(0);
    if (name === 'unreadable sessions with no retained rows') {
      await expect(main(page).getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeVisible();
      await expect(main(page).getByRole('progressbar')).toHaveCount(0);
    } else {
      await expect(main(page).getByText('Lowest confidence · All time')).toBeVisible();
      await expect(main(page).getByRole('button', { name: 'Log study for Science' })).toBeEnabled();
      await openData(page);
      await expect(csvButton(page)).toBeEnabled();
    }
    await followTab(page, 'History');
    await expect(main(page).getByText(partialCopy)).toHaveCount(0);
    if (name === 'unreadable sessions with no retained rows') {
      await expect(main(page).getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeVisible();
    } else {
      await expect(main(page).getByText('1 session', { exact: true })).toBeVisible();
      await expect(csvButton(page)).toBeEnabled();
    }
  });
}
