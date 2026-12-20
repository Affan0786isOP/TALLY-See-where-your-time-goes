import type { Page } from '@playwright/test';
import { expect, followTab, observeErrors, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

async function addExam(page: Page, name: string, subject: string, date: string) {
  await page.getByRole('button', { name: 'Add exam', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add exam' });
  await dialog.getByLabel('Exam name').fill(name);
  await dialog.getByLabel('Subject').fill(subject);
  await dialog.locator('input[type=date]').fill(date);
  await dialog.getByRole('button', { name: 'Save exam' }).click();
  await expect(dialog).toBeHidden();
}

test('V16-002 selected profile shows the closest exam for the due subject and hides stale context after a peer save', async ({
  page, context, problems,
}) => {
  test.slow();
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  const original = await selectSample(page);
  await followTab(page, 'Study tools');
  await addExam(page, 'Mechanics', 'Science', '2026-12-23');
  await addExam(page, 'Geometry', 'Maths', '2026-12-16');
  await addExam(page, 'Optics', 'Science', '2026-12-19');
  await followTab(page, 'Dashboard');

  const revision = page.getByRole('region', { name: 'Time to revise' });
  const matching = revision.getByText(/Matching exam/);
  await expect(page.getByRole('region', { name: 'Next exam' })).toContainText('Geometry');
  await expect(revision.getByRole('button', { name: 'Log study for Science' }))
    .toHaveAccessibleDescription(/Matching exam: Optics.*do not change the order/);
  await expect(matching.locator('time')).toHaveAttribute('datetime', '2026-12-19');

  const peer = await context.newPage();
  await observeErrors(peer, problems);
  await peer.goto('/#/dashboard');
  await expect(peer.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await followTab(peer, 'Study tools');
  await expect(peer.getByRole('button', { name: 'Edit Optics' })).toBeVisible();
  await addExam(peer, 'Electronics', 'Science', '2026-12-17');
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(matching).toHaveCount(0);
  await expect(revision).toBeVisible();

  await page.reload();
  await expect(matching).toContainText('Electronics');
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
