import { readFile } from 'node:fs/promises';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

const dataPanel = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'Manage data' });
const restoreRegion = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'Restore a Tally backup' });

async function openTool(page: import('@playwright/test').Page, name: string) {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: name }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) await panel.locator('summary').click();
  return panel;
}

// Restoration deliberately navigates to a fresh document. Verify that the
// Dashboard's inline artwork resolves in the new document, including at widths
// where the decorative element is intentionally hidden.
async function waitForDashboardArtwork(page: import('@playwright/test').Page) {
  const art = page.locator('svg.week-art use');
  await expect(art).toHaveAttribute('href', '#tally-week-art');
  expect(await art.evaluate(node => Boolean(document.querySelector(`${node.getAttribute('href')} path`)))).toBe(true);
  if (await page.locator('svg.week-art').isVisible()) {
    expect(await art.evaluate(node => (node as SVGGraphicsElement).getBBox().width)).toBeGreaterThan(0);
  }
}

async function reloadRestoredDashboard(page: import('@playwright/test').Page) {
  await waitForDashboardArtwork(page);
  await page.reload();
  await waitForDashboardArtwork(page);
}

async function downloadBackup(page: import('@playwright/test').Page, path: string) {
  await dataPanel(page).getByRole('button', { name: 'Back up', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Back up this device' });
  await expect(summary).toBeVisible();
  const event = page.waitForEvent('download');
  await summary.getByRole('button', { name: 'Download', exact: true }).click();
  const download = await event;
  expect(await download.failure()).toBeNull();
  await download.saveAs(path);
  await expect(summary).toContainText('Last backup started on this device');
  await summary.getByRole('button', { name: 'Cancel', exact: true }).click();
}

test('selected profile JSON backup restores plan, preferences and progress, with workspace Undo', async ({ page }, testInfo) => {
  test.slow();
  const legacy = await selectSample(page);
  const backup = testInfo.outputPath('workspace-backup.json');
  const plan = await openTool(page, 'Study plan');
  await plan.getByLabel('Goal subject').fill('Fictional Astrobiology');
  await plan.getByLabel('Weekly minutes').fill('275');
  await plan.getByRole('button', { name: 'Set subject goal' }).click();

  await expect(plan.getByText('Study plan saved.')).toBeVisible();
  const progress = await openTool(page, 'Personal progress');
  await progress.getByRole('checkbox', { name: 'Show milestones' }).check();
  await progress.getByRole('checkbox', { name: 'Show personal bests' }).check();
  await progress.getByRole('button', { name: 'Save choices' }).click();
  await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();

  const preferences = await openTool(page, 'Preferences');
  await preferences.getByRole('radio', { name: 'Compact' }).check();
  await preferences.getByRole('button', { name: 'Save preferences' }).click();
  await expect(preferences.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
  await followTab(page, 'Dashboard');
  await downloadBackup(page, backup);

  const envelope = JSON.parse(await readFile(backup, 'utf8'));
  expect(envelope.format).toBe('tally-backup');
  expect(envelope.workspace.plan.subjectGoals).toEqual([{ subject: 'Fictional Astrobiology', minutes: 275 }]);
  expect(envelope.workspace.preferences.layout).toBe('compact');
  expect(envelope.workspace.progress.milestones).toBe(true);
  expect(envelope.workspace.progress.personalBests).toBe(true);

  const undoPlan = await openTool(page, 'Study plan');
  await undoPlan.getByRole('button', { name: 'Remove Fictional Astrobiology goal' }).click();
  await expect(undoPlan.getByRole('heading', { name: 'Fictional Astrobiology' })).toHaveCount(0);
  const undoProgress = await openTool(page, 'Personal progress');
  await undoProgress.getByRole('checkbox', { name: 'Show milestones' }).uncheck();
  await undoProgress.getByRole('checkbox', { name: 'Show personal bests' }).uncheck();
  await undoProgress.getByRole('button', { name: 'Save choices' }).click();
  await expect(undoProgress.getByText('Choices saved.')).toBeVisible();
  const undoPreferences = await openTool(page, 'Preferences');
  await undoPreferences.getByRole('radio', { name: 'Standard' }).check();
  await undoPreferences.getByRole('button', { name: 'Save preferences' }).click();

  await expect(page.locator('html')).toHaveAttribute('data-layout', 'standard');
  await followTab(page, 'Dashboard');
  const restore = restoreRegion(page);
  await restore.getByLabel('Backup file').setInputFiles(backup);
  await restore.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(restore.getByRole('heading', { name: 'Restore preview' })).toBeVisible();
  await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
  await Promise.all([page.waitForEvent('load'), restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click()]);
  await reloadRestoredDashboard(page);

  const restoredPlan = await openTool(page, 'Study plan');
  await expect(restoredPlan.getByRole('heading', { name: 'Fictional Astrobiology', level: 3 })).toBeVisible();
  const restoredProgress = await openTool(page, 'Personal progress');
  await expect(restoredProgress.getByRole('checkbox', { name: 'Show milestones' })).toBeChecked();
  await expect(restoredProgress.getByRole('checkbox', { name: 'Show personal bests' })).toBeChecked();
  const restoredPreferences = await openTool(page, 'Preferences');
  await expect(restoredPreferences.getByRole('radio', { name: 'Compact' })).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(legacy);

  await followTab(page, 'Dashboard');
  const undo = dataPanel(page).getByRole('button', { name: 'Undo last restore', exact: true });
  await undo.click();
  const confirm = page.getByRole('button', { name: 'Confirm Undo', exact: true });
  await expect(confirm).toBeVisible();
  await Promise.all([page.waitForEvent('load'), confirm.click()]);
  await reloadRestoredDashboard(page);
  const undonePlan = await openTool(page, 'Study plan');
  await expect(undonePlan.getByRole('heading', { name: 'Fictional Astrobiology', level: 3 })).toHaveCount(0);
  const undoneProgress = await openTool(page, 'Personal progress');
  await expect(undoneProgress.getByRole('checkbox', { name: 'Show milestones' })).not.toBeChecked();
  await expect(undoneProgress.getByRole('checkbox', { name: 'Show personal bests' })).not.toBeChecked();
  const undonePreferences = await openTool(page, 'Preferences');
  await expect(undonePreferences.getByRole('radio', { name: 'Standard' })).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(legacy);
});
