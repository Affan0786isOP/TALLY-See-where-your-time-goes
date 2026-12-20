import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const subject = (page: Page) => page.getByRole('combobox', { name: 'Subject (optional)' });
const addSubject = (page: Page) => button(page, 'Add a subject (optional)');

async function expectSampleOnly(page: Page, original: string | null) {
  await followTab(page, 'History');
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(3);
  for (const topic of ['Algebra', 'Grammar', 'Motion']) {
    await expect(rows.filter({ has: page.getByText(topic, { exact: true }) })).toContainText('60 min');
  }
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
}

async function suggest(page: Page, query: string, expected: string) {
  const field = subject(page);
  await field.fill(query);
  await expect(page.getByRole('option', { name: expected, exact: true })).toBeVisible();
  await field.press('ArrowDown');
  await field.press('Enter');
  await expect(field).toHaveValue(expected);
  await expect(field).toHaveAttribute('aria-expanded', 'false');
}

test('F-009 a preset applies only its own subject and canceling an edit leaves the selection intact', async ({ page }) => {
  const original = await selectSample(page);
  await followTab(page, 'Focus');
  await button(page, 'Presets').click();
  await page.getByLabel('Preset name').fill('Reading block');
  await page.getByLabel('Subject (optional)').fill('  Modern   History  ');
  await button(page, 'Save current setup').click();
  await expect(button(page, 'Reading block')).toBeEnabled();
  await page.reload();
  await expect(addSubject(page)).toBeVisible();
  await button(page, 'Presets').click();
  await button(page, 'Reading block').click();
  const selected = page.getByRole('heading', { name: 'Modern History', exact: true });
  await expect(selected).toBeVisible();
  await expect(button(page, 'Start')).toBeEnabled();
  await button(page, 'Edit subject').click();
  await suggest(page, '  mAt  ', 'Maths');
  await button(page, 'Close panel').click();
  await expect(selected).toBeVisible();
  await button(page, 'Edit subject').click();
  await expect(subject(page)).toHaveValue('Modern History');
  await button(page, 'Close panel').click();

  await button(page, 'Presets').click();
  await button(page, '15 minutes').click();
  await expect(page.getByLabel('Duration (minutes)')).toHaveValue('15');
  await expect(addSubject(page)).toBeVisible();
  await addSubject(page).click();
  await expect(subject(page)).toHaveValue('');
  await button(page, 'Close panel').click();
  await expectSampleOnly(page, original);
});

test('F-009 only a valid explicit correction changes a running subject and discard clears it without credit', async ({ page }) => {
  await page.clock.install();
  const original = await selectSample(page);
  await followTab(page, 'Focus');
  await addSubject(page).click();
  await suggest(page, 'sci', 'Science');
  await button(page, 'Apply').click();
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await page.clock.fastForward(65_000);
  await button(page, 'Edit subject').click();
  await expect(subject(page)).toHaveValue('Science');
  await subject(page).fill('x'.repeat(61));
  await expect(subject(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Use 60 characters or fewer for the subject.')).toBeVisible();
  await button(page, 'Apply').click();
  await expect(subject(page)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Science', exact: true })).toBeVisible();
  await suggest(page, 'ENg', 'English');
  await button(page, 'Apply').click();
  const corrected = page.getByRole('heading', { name: 'English', exact: true });
  await expect(corrected).toBeVisible();
  await button(page, 'Pause').click();
  await expect(button(page, 'Resume')).toBeEnabled();
  await page.reload();
  await expect(corrected).toBeVisible();
  await expect(button(page, 'Resume')).toBeEnabled();
  await button(page, 'Discard timer').click();
  await button(page, 'Confirm discard').click();
  await expect(button(page, 'Start')).toBeEnabled();
  await expect(addSubject(page)).toBeVisible();
  await addSubject(page).click();
  await expect(subject(page)).toHaveValue('');
  await button(page, 'Close panel').click();
  await expectSampleOnly(page, original);
});
