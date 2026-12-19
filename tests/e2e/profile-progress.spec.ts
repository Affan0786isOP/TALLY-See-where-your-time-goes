import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';
import type { Page } from '@playwright/test';

const historyRow = (page: Page, topic: string) =>
  page.getByRole('main').getByRole('listitem').filter({ has: page.getByText(topic, { exact: true }) });

async function openEdit(page: Page, topic: string) {
  await historyRow(page, topic).getByRole('button', { name: /^Edit / }).click();
  return page.getByRole('dialog', { name: 'Edit session' });
}

async function openProgress(page: Page) {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: 'Personal progress' }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) await panel.locator('summary').click();
  await expect(panel).toHaveJSProperty('open', true);
  return panel;
}

test.describe('Selected profile progress privacy', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-19T12:00:00+05:30'));
    await selectSample(page);
    // Three sample hours plus seven fictional hours cross the first milestone.
    await followTab(page, 'History');
    await page.getByRole('button', { name: 'Add session', exact: true }).click();
    const add = page.getByRole('dialog', { name: 'Add session' });
    await add.getByLabel('Subject', { exact: true }).fill('Private geometry');
    await add.getByLabel('Topic (optional)').fill('Private constructions');
    await add.getByLabel('Minutes studied').fill('420');
    await add.getByRole('radio', { name: '2', exact: true }).press('Space');
    await add.getByRole('button', { name: 'Save session' }).click();
    await expect(add).toBeHidden();
  });

  test('opt-in milestones and personal bests are derived from the selected profile and rest days persist', async ({ page }) => {
    const progress = await openProgress(page);
    const milestones = progress.getByRole('checkbox', { name: 'Show milestones' });
    const bests = progress.getByRole('checkbox', { name: 'Show personal bests' });
    await expect(milestones).not.toBeChecked();
    await expect(bests).not.toBeChecked();
    await milestones.check();
    await bests.check();
    const celebrate = progress.getByRole('checkbox', { name: /Celebrate new milestones/ });
    await expect(celebrate).not.toBeChecked();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await celebrate.check();

    // Fictional rest date, independent of the machine's current date.
    await progress.getByLabel('Rest date').fill('2026-12-21');
    await progress.getByRole('button', { name: 'Add rest day' }).click();
    await progress.getByRole('button', { name: 'Save choices' }).click();
    await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
    await expect(progress.getByRole('heading', { name: 'Milestones', level: 3 })).toBeVisible();
    await expect(progress.getByRole('heading', { name: 'Personal bests', level: 3 })).toBeVisible();

    const note = progress.getByText(/Milestone reached today: 10 hours logged/);
    await expect(note).toBeVisible();
    await expect(note).toHaveCSS('animation-name', 'none');
    await page.reload();
    const reloaded = await openProgress(page);
    await expect(reloaded.getByRole('checkbox', { name: 'Show milestones' })).toBeChecked();
    await expect(reloaded.getByRole('checkbox', { name: 'Show personal bests' })).toBeChecked();
    await expect(reloaded.getByText('21 December 2026')).toBeVisible();
    await expect(reloaded.getByText(/Milestone reached today/)).toHaveCSS('animation-name', 'none');
    await followTab(page, 'Dashboard');
    await page.getByRole('button', { name: 'Clear all data', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('4 sessions');
    await expect(dialog).toContainText('progress choices, 1 rest day');
    await expect(dialog).not.toContainText('weekly block');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
  });

  test('private preview contains only opted-in aggregates and hides opted-out milestones and bests', async ({ page }) => {
    const progress = await openProgress(page);
    await progress.getByRole('checkbox', { name: 'Show my study streak' }).check();
    await progress.getByRole('checkbox', { name: 'Show milestones' }).check();
    await progress.getByRole('checkbox', { name: 'Show personal bests' }).check();
    await progress.getByRole('button', { name: 'Save choices' }).click();
    await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
    await progress.getByRole('button', { name: 'Preview summary' }).click();
    const preview = progress.getByRole('region', { name: 'Share preview' });
    await expect(preview).toBeVisible();
    await expect(preview.getByText('10 hours logged')).toBeVisible();
    await expect(preview).not.toContainText(/Private geometry|Private constructions|2026/);
    await expect(preview.getByText(/Best day:|Best 7 days:/)).toHaveCount(2);

    await progress.getByRole('checkbox', { name: 'Show milestones' }).uncheck();
    await progress.getByRole('checkbox', { name: 'Show personal bests' }).uncheck();
    await progress.getByRole('button', { name: 'Save choices' }).click();
    await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
    await expect(progress.getByRole('heading', { name: 'Milestones', level: 3 })).toHaveCount(0);
    await expect(progress.getByRole('heading', { name: 'Personal bests', level: 3 })).toHaveCount(0);
    await progress.getByRole('button', { name: 'Preview summary' }).click();
    await expect(preview.getByText(/milestone|10 hours logged|best day|best 7 days/i)).toHaveCount(0);
    await expect(preview.getByText(/No subjects, topics, dates or rest days are included\./)).toBeVisible();
  });

  test('personal bests reconcile History edits and deletes, and full opt-out preserves records across reload', async ({ page }) => {
    const topic = 'Private constructions';
    const progress = await openProgress(page);
    await progress.getByRole('checkbox', { name: 'Show personal bests' }).check();
    await progress.getByRole('button', { name: 'Save choices' }).click();
    await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
    await expect(progress.getByRole('region', { name: 'Personal bests', exact: true })).toContainText('Best day: 8 h');

    await followTab(page, 'History');
    const edit = await openEdit(page, topic);
    await edit.getByLabel('Minutes studied').fill('60');
    await edit.getByRole('button', { name: 'Save changes' }).click();
    await expect(edit).toBeHidden();
    await expect((await openProgress(page)).getByRole('region', { name: 'Personal bests', exact: true })).toContainText('Best day: 2 h');

    await followTab(page, 'History');
    await historyRow(page, topic).getByRole('button', { name: /^More actions / }).click();
    await page.getByRole('button', { name: 'Delete session', exact: true }).click();
    const confirm = page.getByRole('dialog', { name: 'Delete this session?' });
    await confirm.getByRole('button', { name: 'Delete session', exact: true }).click();
    await expect(confirm).toBeHidden();
    await expect(historyRow(page, topic)).toHaveCount(0);
    const afterDelete = await openProgress(page);
    await expect(afterDelete.getByRole('region', { name: 'Personal bests', exact: true })).toContainText('Best day: 1 h');

    for (const label of ['Show my study streak', 'Offer a private return recap', 'Show milestones', 'Show personal bests', /Celebrate new milestones/]) {
      const checkbox = afterDelete.getByRole('checkbox', { name: label });
      if (await checkbox.isChecked()) await checkbox.uncheck();
    }
    await afterDelete.getByRole('button', { name: 'Save choices' }).click();
    await expect(afterDelete.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
    await expect(afterDelete.getByRole('heading', { name: 'Personal bests', level: 3 })).toHaveCount(0);
    await page.reload();
    const reloaded = await openProgress(page);
    for (const label of ['Show my study streak', 'Offer a private return recap', 'Show milestones', 'Show personal bests', /Celebrate new milestones/]) {
      await expect(reloaded.getByRole('checkbox', { name: label })).not.toBeChecked();
    }
    await expect(reloaded.getByRole('heading', { name: 'Personal bests', level: 3 })).toHaveCount(0);
    await followTab(page, 'History');
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
    await expect(page.getByText('Algebra', { exact: true })).toBeVisible();
  });
});
