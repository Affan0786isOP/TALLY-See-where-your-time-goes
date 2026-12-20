import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

const DAY_MS = 24 * 60 * 60 * 1000;

const DISTINCT_SUBJECTS = [
  'Biology',
  'Chemistry',
  'Physics',
  'World History',
  'Geography',
  'Economics',
  'Computer Science',
  'Literature',
  'Philosophy',
  'Statistics',
] as const;

async function addSession(page: Page, subject: string, minutes = '30', confidence = '4') {
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add session' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Subject').fill(subject);
  await dialog.getByLabel('Minutes studied').fill(minutes);
  await dialog.getByRole('radio', { name: confidence, exact: true }).check({ force: true });
  await dialog.getByRole('button', { name: 'Save session', exact: true }).click();
  await expect(dialog).toBeHidden();
}

test('selected profile shows backup reminder after 10 new sessions and 30 days, supports 7-day snooze and opt-out across reload', async ({ page }) => {
  test.slow();
  await page.clock.install({ time: new Date('2026-12-01T12:00:00+05:30') });

  await selectSample(page);

  for (const subject of DISTINCT_SUBJECTS) {
    await addSession(page, subject);
  }

  const reminder = page.getByRole('region', { name: 'Time to back up this device' });
  await expect(reminder).toBeHidden();

  await page.clock.fastForward(29 * DAY_MS);
  await expect(reminder).toBeHidden();

  await page.clock.fastForward(DAY_MS);
  await expect(reminder).toBeVisible();
  await expect(reminder).toContainText(
    'You have 10 new sessions and no backup has started on this device in at least 30 days.',
  );
  await expect(reminder.getByRole('button', { name: 'Back up', exact: true })).toBeVisible();

  await reminder.getByRole('button', { name: 'Snooze 7 days', exact: true }).click();
  await expect(reminder).toBeHidden();

  await page.reload();
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await expect(reminder).toBeHidden();

  // Let the real IndexedDB startup verification finish before advancing
  // the browser clock past its transaction timeout.
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('0 h of 10 h');
  await expect(page.getByText(/No sessions in the last 7 days/)).toBeVisible();
  await expect(page.locator('#lumi-entry')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Study time comparison' })).toHaveCount(0);
  await page.clock.fastForward(6 * DAY_MS);
  await expect(reminder).toBeHidden();

  await page.clock.fastForward(DAY_MS);
  await expect(reminder).toBeVisible();
  await expect(reminder).toContainText(
    'You have 10 new sessions and no backup has started on this device in at least 30 days.',
  );

  await page.getByText('Backup settings', { exact: true }).click();
  const optIn = page.getByRole('checkbox', { name: 'Remind me to back up', exact: true });
  await expect(optIn).toBeChecked();
  await expect(page.getByText('Shows an inline reminder after 30 days and 10 new sessions.')).toBeVisible();

  await optIn.click();
  await expect(optIn).not.toBeChecked();
  await expect(page.getByText('Backup reminders are turned off on this device.')).toBeVisible();
  await expect(reminder).toBeHidden();

  await page.reload();
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await expect(reminder).toBeHidden();

  await page.getByText('Backup settings', { exact: true }).click();
  await expect(optIn).not.toBeChecked();
  await expect(page.getByText('Backup reminders are turned off on this device.')).toBeVisible();
});
