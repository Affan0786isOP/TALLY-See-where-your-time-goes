import { readFile } from 'node:fs/promises';
import type { Download, Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { expect, SEED, test } from './fixtures';

const fixedTime = new Date('2026-12-19T00:02:03+05:30');
const sample: Session[] = [
  { id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-17', createdAt: 1, subject: 'English', topic: 'Reading', minutes: 20, confidence: 3 },
  { id: '00000000-0000-4000-8000-000000000002', studyDate: '2026-12-18', createdAt: 2, subject: 'Science', topic: '+réviser, "now"', minutes: 30, confidence: 4 },
  { id: '00000000-0000-4000-8000-000000000003', studyDate: '2026-12-18', createdAt: 3, subject: 'Science', topic: 'Motion', minutes: 45, confidence: 2 },
  { id: '00000000-0000-4000-8000-000000000004', studyDate: '2026-12-17', createdAt: 4, subject: 'Science', topic: 'Earlier lesson', minutes: 15, confidence: 1 },
];
const header = '\uFEFFDate,Subject,Topic,Minutes,Confidence\r\n';
const motion = '2026-12-18,"Science","Motion",45,2\r\n';
const formulaLike = '2026-12-18,"Science","\'+réviser, ""now""",30,4\r\n';
const earlier = '2026-12-17,"Science","Earlier lesson",15,1\r\n';
const english = '2026-12-17,"English","Reading",20,3\r\n';

async function openHistory(page: Page, sessions: readonly Session[]) {
  await page.clock.setFixedTime(fixedTime);
  await page.addInitScript((data) => localStorage.setItem('tally.data', data), JSON.stringify({ ...SEED, sessions }));
  await page.goto('/#/history');
}

async function verifyDownload(download: Download, scope: 'all' | 'filtered', expected: string) {
  expect(download.suggestedFilename()).toBe(`tally-sessions-${scope}-2026-12-19-000203.csv`);
  expect(await download.failure()).toBeNull();
  expect(await readFile(await download.path())).toEqual(Buffer.from(expected, 'utf8'));
}

test('DP-09: History downloads exactly the displayed records without touching storage or uploading', async ({ page }) => {
  await openHistory(page, sample);
  const search = page.getByRole('searchbox');
  await expect(search).toBeVisible();
  const storageBefore = await page.evaluate(() => JSON.stringify(localStorage));
  const nonReadRequests: string[] = [];
  const externalRequests: string[] = [];
  const origin = new URL(page.url()).origin;
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (!['GET', 'HEAD'].includes(request.method())) nonReadRequests.push(request.method());
    if (['https:', 'http:'].includes(url.protocol) && url.origin !== origin) externalRequests.push(url.origin);
  });

  const all = page.getByRole('button', { name: 'Export all 4 sessions as CSV' });
  await expect(all).toHaveAccessibleDescription(/Spreadsheet copy, not a full backup/);
  const allDownload = page.waitForEvent('download');
  await all.click();
  await verifyDownload(await allDownload, 'all', header + motion + formulaLike + earlier + english);

  const filters = page.getByRole('button', { name: 'Filters', exact: true });
  const hasSheet = await filters.isVisible();
  if (hasSheet) await filters.click();
  await page.getByRole('combobox', { name: 'Subject' }).selectOption({ label: 'Science' });
  await page.getByLabel('From', { exact: true }).fill('2026-12-18');
  if (hasSheet) await page.getByRole('button', { name: 'Show results' }).click();
  await search.fill('réviser');

  const filtered = page.getByRole('button', { name: 'Export 1 matching session as CSV' });
  const filteredDownload = page.waitForEvent('download');
  await filtered.click();
  await verifyDownload(await filteredDownload, 'filtered', header + formulaLike);
  await expect(page.getByText(/CSV download requested: tally-sessions-filtered-/)).toBeVisible();

  await search.fill('missing subject or topic');
  await expect(page.getByRole('button', { name: 'Export 0 matching sessions as CSV' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Export all 4 sessions as CSV' })).toHaveCount(0);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(storageBefore);
  expect(nonReadRequests).toEqual([]);
  expect(externalRequests).toEqual([]);
});

test('an empty History has no available download', async ({ page }) => {
  await openHistory(page, []);
  await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export all 0 sessions as CSV' })).toBeDisabled();
});
