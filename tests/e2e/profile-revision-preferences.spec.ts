import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

async function preferences(page: Page) {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: /^Preferences$/ }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) await panel.locator('summary').first().click();
  return {
    enabled: panel.getByRole('checkbox', { name: 'Remind me to revise subjects' }),
    threshold: panel.getByLabel('Subject is due after'),
    save: async () => {
      await panel.getByRole('button', { name: 'Save preferences' }).click();
      await expect(panel.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
      await followTab(page, 'Dashboard');
    },
  };
}

// Compare the selected profile's records separately from its preferences and write receipts.
function records(page: Page) {
  return page.evaluate(() => new Promise<{ data: { sessions: unknown[] }; focus: unknown; settings: unknown }>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onerror = () => reject(read.error);
      read.onsuccess = () => {
        const { data, focus, settings } = read.result;
        resolve({ data, focus, settings });
      };
      db.close();
    };
  }));
}

test('V17-004 selected revision interval and mute survive reload without changing study records', async ({ page }) => {
  test.slow();
  await page.clock.setFixedTime(new Date('2026-12-19T12:00:00+05:30'));
  const original = await selectSample(page);
  const before = await records(page);
  expect(before.data.sessions).toHaveLength(3);
  const revision = page.getByRole('region', { name: 'Time to revise' });
  const logScience = revision.getByRole('button', { name: 'Log study for Science' });
  // The sample has Science three days ago, English yesterday and Maths today.
  await expect(logScience).toBeVisible();
  await expect(revision).not.toContainText('English');

  let controls = await preferences(page);
  await expect(controls.enabled).toBeChecked();
  await expect(controls.threshold).toHaveValue('3');
  await controls.threshold.selectOption('4');
  await controls.save();
  await expect(revision).toContainText('No revision due');
  await page.reload();
  await expect(revision).toContainText('No revision due');
  await expect(logScience).toHaveCount(0);

  controls = await preferences(page);
  await expect(controls.threshold).toHaveValue('4');
  await controls.threshold.selectOption('1');
  await controls.save();
  await expect(logScience).toBeVisible();
  await expect(revision.getByRole('listitem')).toContainText('English');
  await expect(revision).not.toContainText('Maths');

  controls = await preferences(page);
  await controls.enabled.uncheck();
  await controls.save();
  await expect(page.getByRole('region', { name: 'Weakest subject' })).toContainText('Science');
  await expect(revision).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Weakest subject' })).toContainText('Science');
  await expect(revision).toHaveCount(0);
  expect(await records(page)).toEqual(before);

  controls = await preferences(page);
  await expect(controls.enabled).not.toBeChecked();
  await expect(controls.threshold).toHaveValue('1');
  await controls.enabled.check();
  await controls.save();
  await expect(logScience).toBeVisible();
  await expect(revision.getByRole('listitem')).toContainText('English');
  expect(await records(page)).toEqual(before);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
