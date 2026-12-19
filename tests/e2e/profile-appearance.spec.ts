import type { Locator, Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

// Study tools hosts Preferences as a native <details> panel.
async function openPreferences(page: Page) {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: 'Preferences' }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) {
    await panel.locator('summary').first().click();
  }
  await expect(panel).toHaveJSProperty('open', true);
  return panel;
}

async function expectChoices(panel: Locator, choices: { theme: string; layout: string; date: string;
  time: string; duration: string; week: string }) {
  await expect(panel.getByRole('radio', { name: choices.theme, exact: true })).toBeChecked();
  await expect(panel.getByRole('radio', { name: choices.layout, exact: true })).toBeChecked();
  await expect(panel.getByLabel('Date', { exact: true })).toHaveValue(choices.date);
  await expect(panel.getByLabel('Time', { exact: true })).toHaveValue(choices.time);
  await expect(panel.getByLabel('Study time', { exact: true })).toHaveValue(choices.duration);
  await expect(panel.getByLabel(/^Report week/)).toHaveValue(choices.week);
}

// Same sample rows, shown with the chosen date and study-time formats.
async function expectHistory(page: Page, today: string, row: string) {
  await followTab(page, 'History');
  await expect(page.getByRole('heading', { name: `Today · ${today}`, exact: true })).toBeVisible();
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(3);
  for (const topic of ['Algebra', 'Grammar', 'Motion']) {
    await expect(rows.filter({ has: page.getByText(topic, { exact: true }) })).toContainText(row);
  }
}

const studyRecords = (page: Page) => page.evaluate(() => new Promise<{
  sessions: unknown[]; exams: unknown[]; goalMinutes: number; original: string | null;
}>((resolve, reject) => {
  const open = indexedDB.open('tally.profile.v2');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const read = db.transaction('candidate').objectStore('candidate').get('current');
    read.onerror = () => reject(read.error);
    read.onsuccess = () => {
      const { sessions, exams, goalMinutes } = read.result.data;
      resolve({ sessions, exams, goalMinutes, original: localStorage.getItem('tally.data') });
    };
    db.close();
  };
}));

test('theme, density and formats survive reload and reach History; Reset appearance keeps records and formats', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-19T12:00:00+05:30'));
  await selectSample(page);
  const records = await studyRecords(page);
  expect(records.sessions).toHaveLength(3);
  const html = page.locator('html');

  let preferences = await openPreferences(page);
  await preferences.getByRole('radio', { name: 'Dark', exact: true }).check();
  await preferences.getByRole('radio', { name: 'Compact', exact: true }).check();
  await preferences.getByLabel('Date', { exact: true }).selectOption('iso');
  await preferences.getByLabel('Time', { exact: true }).selectOption('24h');
  await preferences.getByLabel('Study time', { exact: true }).selectOption('clock');
  await preferences.getByLabel(/^Report week/).selectOption('monday');
  await preferences.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(preferences.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-layout', 'compact');

  const chosen = { theme: 'Dark', layout: 'Compact', date: 'iso', time: '24h', duration: 'clock', week: 'monday' };
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-layout', 'compact');
  preferences = await openPreferences(page);
  await expectChoices(preferences, chosen);
  await expectHistory(page, '2026-12-19', '1:00');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-layout', 'compact');

  preferences = await openPreferences(page);
  await preferences.getByRole('button', { name: 'Reset appearance', exact: true }).click();
  await expect(preferences.getByRole('status').filter({
    hasText: 'Appearance reset to System theme and Standard layout.',
  })).toBeVisible();
  // System resolves to the browser's default light scheme.
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(html).toHaveAttribute('data-layout', 'standard');
  await expectChoices(preferences, { ...chosen, theme: 'System', layout: 'Standard' });

  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(html).toHaveAttribute('data-layout', 'standard');
  await expectChoices(await openPreferences(page), { ...chosen, theme: 'System', layout: 'Standard' });
  await expectHistory(page, '2026-12-19', '1:00');
  expect(await studyRecords(page)).toEqual(records);
});
