import type { Locator, Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

// It is January in the profile's local time and still December in UTC.
const localNewYear = new Date('2027-01-01T00:15:00+05:30');
const button = (within: Page | Locator, name: string) => within.getByRole('button', { name, exact: true });
const summary = (reports: Locator, label: string) =>
  reports.locator('dt').and(reports.getByText(label, { exact: true })).locator('..');
const subjectTable = (reports: Locator) => reports.getByRole('table', { name: 'Study time by subject', exact: true });
const historyRow = (page: Page, topic: string) =>
  page.getByRole('main').getByRole('listitem').filter({ has: page.getByText(topic, { exact: true }) });

async function openReports(page: Page) {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: /^Study reports$/ }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) {
    await panel.locator('summary').first().click();
  }
  const reports = page.getByRole('region', { name: 'Study reports', exact: true });
  await expect(reports).toBeVisible();
  return reports;
}

async function openEdit(page: Page, topic: string) {
  await historyRow(page, topic).getByRole('button', { name: /^Edit / }).click();
  return page.getByRole('dialog', { name: 'Edit session' });
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(localNewYear);
  await selectSample(page);
});

test('weekly and monthly reports and daily times reconcile a History edit across local periods', async ({ page }) => {
  const before = await openReports(page);
  await expect(summary(before, 'Last 7 days')).toContainText('3 sessions across 3 days');
  await expect(summary(before, 'Last 7 days')).toContainText('3 h');
  await expect(summary(before, 'Last 7 days')).toContainText('Average confidence 2.7 / 5');
  await expect(summary(before, 'Previous 7 days')).toContainText('No sessions');
  await before.getByLabel('Report period').selectOption('monthly');
  await expect(summary(before, 'Month to date')).toContainText('1 January 2027');
  await expect(summary(before, 'Month to date')).toContainText('1 session across 1 day');
  await expect(summary(before, 'Same dates last month')).toContainText('No sessions');
  await expect(before.getByText(/^Full previous month .*\. 2 h\.$/)).toBeVisible();

  await followTab(page, 'History');
  const edit = await openEdit(page, 'Algebra');
  await expect(edit.getByLabel('Study date')).toHaveValue('2027-01-01');
  await edit.getByLabel('Study date').fill('2026-12-25');
  await edit.getByLabel('Minutes studied').fill('75');
  await edit.getByRole('radio', { name: '5', exact: true }).press('Space');
  await button(edit, 'Save changes').click();
  await expect(edit).toBeHidden();
  await expect(historyRow(page, 'Algebra')).toContainText('75 min');
  await expect(historyRow(page, 'Algebra')).toContainText('Confidence 5/5');

  const after = await openReports(page);
  await after.getByLabel('Report period').selectOption('weekly');
  await expect(summary(after, 'Last 7 days')).toContainText('2 sessions across 2 days');
  await expect(summary(after, 'Last 7 days')).toContainText('2 h');
  await expect(summary(after, 'Last 7 days')).toContainText('Average confidence 2.0 / 5');
  await expect(summary(after, 'Previous 7 days')).toContainText('1 session across 1 day');
  await expect(summary(after, 'Previous 7 days')).toContainText('Average confidence 5.0 / 5');
  await expect(subjectTable(after).getByRole('row', { name: /^Maths / }).getByRole('cell'))
    .toHaveText(['No sessions', '1 h 15 min']);
  await expect(after.getByText(/^2 h logged toward a 10 h goal\./)).toBeVisible();

  await after.getByText('View daily study times', { exact: true }).click();
  const days = after.getByRole('table', { name: /Daily study times/ });
  await expect(days.getByRole('row', { name: /^1 January 2027 / }).getByRole('cell')).toHaveText('No sessions');
  await expect(days.getByRole('row', { name: /^25 December 2026 / }).getByRole('cell')).toHaveText('1 h 15 min');

  await page.reload();
  const reloaded = await openReports(page);
  await reloaded.getByLabel('Report period').selectOption('monthly');
  await expect(summary(reloaded, 'Month to date')).toContainText('No sessions');
  await expect(summary(reloaded, 'Same dates last month')).toContainText('No sessions');
  await expect(reloaded.getByText('No sessions in these periods.', { exact: true })).toBeVisible();
  await expect(reloaded.getByText(/^Full previous month .*\. 3 h 15 min\.$/)).toBeVisible();
});

test('subject confidence trends recalculate from saved sessions after adding, editing and deleting a rating', async ({ page }) => {
  const topic = 'Fictional probability notes';
  const expectMathsConfidence = async (rating: string) => {
    const reports = await openReports(page);
    await reports.getByLabel('Confidence subject').selectOption({ label: 'Maths' });
    const trends = reports.getByRole('heading', { name: 'Confidence trends', exact: true }).locator('..');
    await expect(summary(trends, '26 December 2026 to 1 January 2027')).toContainText(rating);
  };
  await expectMathsConfidence('4.0 / 5');

  await followTab(page, 'History');
  await button(page, 'Add session').click();
  const add = page.getByRole('dialog', { name: 'Add session' });
  await add.getByLabel('Subject', { exact: true }).fill('Maths');
  await add.getByLabel('Topic (optional)').fill(topic);
  await add.getByLabel('Minutes studied').fill('15');
  await add.getByRole('radio', { name: '2', exact: true }).press('Space');
  await button(add, 'Save session').click();
  await expect(add).toBeHidden();
  await expect(historyRow(page, topic)).toContainText('Confidence 2/5');
  await expectMathsConfidence('3.0 / 5');

  await followTab(page, 'History');
  const edit = await openEdit(page, topic);
  await edit.getByRole('radio', { name: '1', exact: true }).press('Space');
  await button(edit, 'Save changes').click();
  await expect(edit).toBeHidden();
  await expect(historyRow(page, topic)).toContainText('Confidence 1/5');
  await expectMathsConfidence('2.5 / 5');

  await followTab(page, 'History');
  await historyRow(page, topic).getByRole('button', { name: /^More actions / }).click();
  await button(page, 'Delete session').click();
  const confirm = page.getByRole('dialog', { name: 'Delete this session?' });
  await button(confirm, 'Delete session').click();
  await expect(confirm).toBeHidden();
  await expect(historyRow(page, topic)).toHaveCount(0);
  await expectMathsConfidence('4.0 / 5');
});
