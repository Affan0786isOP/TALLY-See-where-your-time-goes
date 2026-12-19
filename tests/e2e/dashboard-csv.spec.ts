import { openData } from './openData';
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { expect, followTab, observeErrors, SEED, test } from './fixtures';

const fixedTime = new Date('2026-12-19T00:02:03+05:30');
const sessions: Session[] = [
  { id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-11-17', createdAt: 5, subject: 'English', topic: 'Reading', minutes: 20, confidence: 3 },
  { id: '00000000-0000-4000-8000-000000000002', studyDate: '2026-12-18', createdAt: 2, subject: 'Science', topic: '+réviser, "now"', minutes: 30, confidence: 4 },
  { id: '00000000-0000-4000-8000-000000000003', studyDate: '2026-12-18', createdAt: 3, subject: 'Maths', minutes: 45, confidence: 2 },
];
const dataPanel = (page: Page) => page.getByRole('region', { name: 'Manage data' });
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
  await openData(page);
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
  await openData(page);
  const panel = dataPanel(page);
  await expect(panel.getByRole('button', { name: /Export all/ })).toHaveCount(0);
  await expect(panel.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
  await clear(page).click();
  await page.getByRole('dialog', { name: 'Clear all data?' }).getByRole('button', { name: 'Cancel' }).click();
  await expect(clear(page)).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBeNull();
});

test('Your data omits export when saved sessions are unreadable, while retaining clear controls', async ({ page }) => {
  await start(page, '{invalid JSON');
  await openData(page);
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
    await openData(page);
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

const reloadNote = "Saved sessions changed or can't be verified. Reload this tab before exporting.";
const localBytes = (page: Page) => page.evaluate(() => JSON.stringify(localStorage));

async function openPeer(page: Page, problems: string[]) {
  const peer = await page.context().newPage();
  await observeErrors(peer, problems);
  await start(peer, JSON.stringify({ ...SEED, sessions }));
  await start(page);
  await openData(page);
  await expect(dataPanel(page).getByRole('button', { name: 'Export all 3 sessions as CSV' })).toBeEnabled();
  return peer;
}

test('an external Clear all data blocks both CSV entry points without touching History or a draft', async ({ page, problems }) => {
  const peer = await openPeer(page, problems);
  await followTab(page, 'History');
  const search = page.getByRole('searchbox');
  const filtered = page.getByRole('button', { name: 'Export 1 matching session as CSV' });
  await search.fill('Science');
  await expect(filtered).toBeEnabled();

  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const draft = page.getByRole('dialog', { name: 'Add session' });
  await draft.getByLabel('Subject').fill('Unsaved Biology');
  await draft.getByLabel('Topic (optional)').fill('My synthetic draft');

  await openData(peer);
  await clear(peer).click();
  await peer.getByRole('dialog', { name: 'Clear all data?' }).getByRole('button', { name: 'Clear all data' }).click();
  await expect(dataPanel(peer).getByRole('button', { name: /Export all/ })).toHaveCount(0);
  const afterClear = await localBytes(peer);
  expect(await peer.evaluate(() => localStorage.getItem('tally.data'))).toBeNull();
  await expect(page.getByText(reloadNote)).toBeAttached();
  await expect(draft.getByLabel('Subject')).toHaveValue('Unsaved Biology');
  await expect(draft.getByLabel('Topic (optional)')).toHaveValue('My synthetic draft');

  await draft.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('dialog', { name: 'Discard this session?' }).getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(search).toHaveValue('Science');
  await expect(filtered).toBeDisabled();
  await filtered.evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.getByText(/CSV download requested:/)).toHaveCount(0);
  await followTab(page, 'Dashboard');
  await openData(page);
  const all = dataPanel(page).getByRole('button', { name: 'Export all 3 sessions as CSV' });
  await expect(all).toBeDisabled();
  await openData(page);
  await expect(dataPanel(page).getByText(reloadNote)).toBeVisible();
  expect(await localBytes(page)).toBe(afterClear);

  await page.reload();
  await expect(dataPanel(page).getByRole('button', { name: /Export all/ })).toHaveCount(0);
  await expect(page.getByText(reloadNote)).toHaveCount(0);
});

test('click-time CSV read blocks an external addition even when the event is not delivered to the app', async ({ page, problems }) => {
  await page.addInitScript(() => window.addEventListener('storage', event => {
    // Register ahead of the app to exercise its missing-event fallback.
    if (event.key === 'tally.data') event.stopImmediatePropagation();
  }));
  const peer = await openPeer(page, problems);
  await peer.getByRole('button', { name: 'Add session', exact: true }).click();
  const form = peer.getByRole('dialog', { name: 'Add session' });
  await form.getByLabel('Subject').fill('Biology');
  await form.getByLabel('Minutes studied').fill('15');
  await form.getByRole('radio', { name: '3', exact: true }).press('Space');
  await form.getByRole('button', { name: 'Save session' }).click();
  await openData(peer);
  await expect(dataPanel(peer).getByRole('button', { name: 'Export all 4 sessions as CSV' })).toBeEnabled();

  await openData(page);
  const oldExport = dataPanel(page).getByRole('button', { name: 'Export all 3 sessions as CSV' });
  await expect(oldExport).toBeEnabled();
  const afterAdd = await localBytes(peer);
  await oldExport.click();
  await openData(page);
  await expect(dataPanel(page).getByText(reloadNote)).toBeVisible();
  await expect(oldExport).toBeDisabled();
  await expect(page.getByText(/CSV download requested:/)).toHaveCount(0);
  expect(await localBytes(page)).toBe(afterAdd);
  await page.reload();
  await openData(page);
  await expect(dataPanel(page).getByRole('button', { name: 'Export all 4 sessions as CSV' })).toBeEnabled();
});

test('unrelated keys and a saved-theme change with unchanged sessions keep export available', async ({ page, problems }) => {
  const peer = await openPeer(page, problems);
  await page.evaluate(() => window.addEventListener('storage', event => {
    document.body.dataset.lastStorageKey = event.key ?? '';
  }));
  await peer.evaluate(() => localStorage.setItem('unrelated-fixture', 'not study data'));
  await expect(page.locator('body')).toHaveAttribute('data-last-storage-key', 'unrelated-fixture');
  await openData(page);
  const all = dataPanel(page).getByRole('button', { name: 'Export all 3 sessions as CSV' });
  await expect(all).toBeEnabled();
  await peer.evaluate(() => {
    const envelope = JSON.parse(localStorage.getItem('tally.data')!);
    localStorage.setItem('tally.data', JSON.stringify({ ...envelope, theme: 'dark' }));
  });
  await expect(page.locator('body')).toHaveAttribute('data-last-storage-key', 'tally.data');
  const storageBefore = await localBytes(page);
  const downloading = page.waitForEvent('download');
  await all.click();
  expect((await downloading).suggestedFilename()).toBe('tally-sessions-all-2026-12-19-000203.csv');
  await expect(page.getByText(reloadNote)).toHaveCount(0);
  expect(await localBytes(page)).toBe(storageBefore);
});

test('a same-tab session save keeps its updated export current', async ({ page }) => {
  await start(page, JSON.stringify({ ...SEED, sessions }));
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Add session' });
  await form.getByLabel('Subject').fill('Biology');
  await form.getByLabel('Minutes studied').fill('15');
  await form.getByRole('radio', { name: '3', exact: true }).press('Space');
  await form.getByRole('button', { name: 'Save session' }).click();
  const downloading = page.waitForEvent('download');
  await openData(page);
  await dataPanel(page).getByRole('button', { name: 'Export all 4 sessions as CSV' }).click();
  expect(await readFile(await (await downloading).path(), 'utf8')).toContain('"Biology","",15,3');
  await expect(page.getByText(reloadNote)).toHaveCount(0);
});

test('an observed origin-wide clear requires reload even if identical bytes are quickly restored', async ({ page, problems }) => {
  const peer = await openPeer(page, problems);
  await openData(page);
  const all = dataPanel(page).getByRole('button', { name: 'Export all 3 sessions as CSV' });
  await expect(all).toBeEnabled();
  const saved = await peer.evaluate(() => localStorage.getItem('tally.data'));
  expect(saved).not.toBeNull();
  await peer.evaluate((raw) => {
    localStorage.clear();
    if (raw !== null) localStorage.setItem('tally.data', raw);
  }, saved);
  await expect(all).toBeDisabled();
  await openData(page);
  await expect(dataPanel(page).getByText(reloadNote)).toBeVisible();
  expect(await peer.evaluate(() => localStorage.getItem('tally.data'))).toBe(saved);
});
