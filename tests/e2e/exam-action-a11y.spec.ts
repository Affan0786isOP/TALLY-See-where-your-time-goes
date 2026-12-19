import { expect, SEED, test } from './fixtures';

test('same-named exam actions expose their own subject and date', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  const exams = [
    { id: '3fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Term test', subject: 'Maths', examDate: '2026-12-20' },
    { id: '4fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Term test', subject: 'Science', examDate: '2026-12-22' },
  ];
  await page.addInitScript(seed => localStorage.setItem('tally.data', JSON.stringify(seed)), { ...SEED, exams });
  await page.goto('/#/study-tools');
  const maths = page.getByRole('listitem').filter({ hasText: 'Maths' });
  const science = page.getByRole('listitem').filter({ hasText: 'Science' });
  for (const action of ['Edit', 'Delete']) {
    await expect(maths.getByRole('button', { name: `${action} Term test`, exact: true })).toHaveAccessibleDescription(/Maths.*20 December 2026/);
    await expect(science.getByRole('button', { name: `${action} Term test`, exact: true })).toHaveAccessibleDescription(/Science.*22 December 2026/);
  }
  await science.getByRole('button', { name: 'Edit Term test', exact: true }).press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Edit exam' });
  await expect(dialog.getByLabel('Subject')).toHaveValue('Science');
  await page.keyboard.press('Escape');
  await expect(science.getByRole('button', { name: 'Edit Term test', exact: true })).toBeFocused();
});
