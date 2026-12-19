import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { expect, followTab, SEED, test } from './fixtures';

const fixedTime = new Date('2026-12-19T00:02:03+05:30');
const sessions: Session[] = [
  { id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-11-17', createdAt: 5, subject: 'English', topic: 'Reading', minutes: 20, confidence: 3 },
  { id: '00000000-0000-4000-8000-000000000002', studyDate: '2026-12-18', createdAt: 2, subject: 'Science', topic: '+réviser, "now"', minutes: 30, confidence: 4 },
  { id: '00000000-0000-4000-8000-000000000003', studyDate: '2026-12-18', createdAt: 3, subject: 'Maths', minutes: 45, confidence: 2 },
];
const dataPanel = (page: Page) => page.getByRole('region', { name: 'Your data' });
const clear = (page: Page) => dataPanel(page).getByRole('button', { name: 'Clear all data' });

async function start(page: Page, raw: string | null = null) {
  await page.clock.setFixedTime(fixedTime);
  if (raw !== null) await page.addInitScript(value => localStorage.setItem('tally.data', value), raw);
  await page.goto('/#/dashboard');
}

test('Your data downloads all confirmed sessions, including dates outside this week and History filters', async ({ page }) => {
  await start(page, JSON.stringify({ ...SEED, sessions }));
  await followTab(page, 'History');
  await page.getByRole('searchbox').fill('Maths');
  await expect(page.getByRole('button', { name: 'Export 1 matching session as CSV' })).toBeEnabled();
  await followTab(page, 'Dashboard');
  const panel = dataPanel(page);
  const button = panel.getByRole('button', { name: 'Export all 3 sessions as CSV' });
  await expect(button).toHaveAccessibleDescription(/Spreadsheet copy, not a full backup/);

  const storageBefore = await page.evaluate(() => JSON.stringify(localStorage));
  const out: string[] = [];
  const origin = new URL(page.url()).origin;
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (!['GET', 'HEAD'].includes(request.method()) || (['http:', 'https:'].includes(url.protocol) && url.origin !== origin)) {
      out.push(request.method() + ' ' + url.origin);
    }
  });
  const downloading = page.waitForEvent('download');
  await button.click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('tally-sessions-all-2026-12-19-000203.csv');
  expect(await download.failure()).toBeNull();
  expect(await readFile(await download.path())).toEqual(Buffer.from(
    '\uFEFFDate,Subject,Topic,Minutes,Confidence\r\n'
    + '2026-12-18,"Maths","",45,2\r\n'
    + '2026-12-18,"Science","\'+réviser, ""now""",30,4\r\n'
    + '2026-11-17,"English","Reading",20,3\r\n', 'utf8',
  ));
  await expect(panel.getByText(/CSV download requested: tally-sessions-all-/)).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(storageBefore);
  expect(out).toEqual([]);
});

test('Your data keeps sample and reset controls available when fresh data has no export', async ({ page }) => {
  await start(page);
  const panel = dataPanel(page);
  await expect(panel.getByRole('button', { name: 'Export all 0 sessions as CSV' })).toBeDisabled();
  await expect(panel.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
  await clear(page).click();
  await page.getByRole('dialog', { name: 'Clear all data?' }).getByRole('button', { name: 'Cancel' }).click();
  await expect(clear(page)).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBeNull();
});

test('Your data omits export when saved sessions are unreadable, while retaining clear controls', async ({ page }) => {
  await start(page, '{invalid JSON');
  const panel = dataPanel(page);
  await expect(panel.getByText(/CSV export is unavailable/)).toBeVisible();
  await expect(panel.getByRole('button', { name: /as CSV/ })).toHaveCount(0);
  await expect(clear(page)).toBeEnabled();
});

for (const data of [
  {
    label: 'conflicting daily totals',
    sessions: [
      { ...sessions[1], minutes: 1000 },
      { ...sessions[2], minutes: 1000 },
    ],
    rowsShown: 2,
  },
  {
    label: 'partially recovered records',
    sessions: [sessions[1], { ...sessions[2], minutes: 0 }],
    rowsShown: 1,
  },
]) {
  test(`with ${data.label}, nonzero visible rows are not exportable in either route`, async ({ page }) => {
    await start(page, JSON.stringify({ ...SEED, sessions: data.sessions }));
    const panel = dataPanel(page);
    await expect(panel.getByText(/CSV export is unavailable/)).toBeVisible();
    await expect(panel.getByRole('button', { name: /as CSV/ })).toHaveCount(0);
    const storageBefore = await page.evaluate(() => JSON.stringify(localStorage));

    await followTab(page, 'History');
    const main = page.getByRole('main');
    await expect(main.getByRole('listitem')).toHaveCount(data.rowsShown);
    await expect(main.getByText(/CSV export is unavailable/)).toBeVisible();
    await expect(main.getByRole('button', { name: /as CSV/ })).toHaveCount(0);
    expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(storageBefore);
  });
}
