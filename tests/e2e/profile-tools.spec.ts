import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';
import type { Page } from '@playwright/test';

// Study tools hosts Reports, Planning, Progress and Preferences as native <details> panels.
async function openTool(page: Page, summary: string) {
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: summary }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) {
    await panel.locator('summary').first().click();
  }
  await expect(panel).toHaveJSProperty('open', true);
  return panel;
}

async function openStudyTools(page: Page) {
  await followTab(page, 'Study tools');
  await expect(page).toHaveURL(/study-tools/);
}

// Everything the app persists: localStorage plus every IndexedDB store of the profile database.
async function persistedState(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const stores: Record<string, unknown> = {};
      for (const name of Array.from(db.objectStoreNames)) {
        stores[name] = await new Promise((resolve, reject) => {
          const read = db.transaction(name).objectStore(name).getAll();
          read.onsuccess = () => resolve(read.result);
          read.onerror = () => reject(read.error);
        });
      }
      return JSON.stringify({ local: localStorage.getItem('tally.data'), stores });
    } finally { db.close(); }
  });
}

test.describe('Study tools integration', () => {
  test.beforeEach(async ({ page }) => {
    await selectSample(page);
    await openStudyTools(page);
  });

  test('Goal simulator is temporary and writes nothing', async ({ page }) => {
    const reports = await openTool(page, 'Study reports');
    const before = await persistedState(page);
    await reports.getByLabel('Planned minutes per day').fill('90');
    await expect(reports.getByText(/^Estimated .* of goal\)\.$/).last()).toBeVisible();
    expect(await persistedState(page)).toBe(before);
    await page.reload();
    expect(await persistedState(page)).toBe(before);
    const reopened = await openTool(page, 'Study reports');
    await expect(reopened.getByLabel('Planned minutes per day')).toHaveValue('');
  });

  test('Study plan persists across reload', async ({ page }) => {
    const planning = await openTool(page, 'Study plan');
    await planning.getByLabel('Goal subject').fill('Chemistry');
    await planning.getByLabel('Weekly minutes').fill('240');
    await planning.getByRole('button', { name: 'Set subject goal' }).click();
    await expect(planning.getByRole('status').filter({ hasText: 'Study plan saved.' })).toBeVisible();
    await expect(planning.getByRole('heading', { name: 'Chemistry', level: 3 })).toBeVisible();

    await page.reload();
    const reloaded = await openTool(page, 'Study plan');
    await expect(reloaded.getByRole('heading', { name: 'Chemistry', level: 3 })).toBeVisible();
    await expect(reloaded.getByRole('button', { name: 'Remove Chemistry goal' })).toBeVisible();
  });

  test('Personal progress choices persist across reload', async ({ page }) => {
    const progress = await openTool(page, 'Personal progress');
    const streak = progress.getByRole('checkbox', { name: 'Show my study streak' });
    const milestones = progress.getByRole('checkbox', { name: 'Show milestones' });
    await streak.check();
    await milestones.check();
    await progress.getByRole('button', { name: 'Save choices' }).click();
    await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
    await expect(progress.getByRole('heading', { name: 'Study streak', level: 3 })).toBeVisible();

    await page.reload();
    const reloaded = await openTool(page, 'Personal progress');
    await expect(reloaded.getByRole('checkbox', { name: 'Show my study streak' })).toBeChecked();
    await expect(reloaded.getByRole('checkbox', { name: 'Show milestones' })).toBeChecked();
    await expect(reloaded.getByRole('checkbox', { name: 'Show personal bests' })).not.toBeChecked();
  });

  test('Compact layout survives reload', async ({ page }) => {
    const html = page.locator('html');
    const preferences = await openTool(page, 'Preferences');
    await preferences.getByRole('radio', { name: 'Compact' }).check();
    await preferences.getByRole('button', { name: 'Save preferences' }).click();
    await expect(preferences.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
    await expect(html).toHaveAttribute('data-layout', 'compact');

    await page.reload();
    await expect(html).toHaveAttribute('data-layout', 'compact');
    const reloaded = await openTool(page, 'Preferences');
    await expect(reloaded.getByRole('radio', { name: 'Compact' })).toBeChecked();
  });
});
