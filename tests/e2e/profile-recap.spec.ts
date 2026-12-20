import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

const fixedToday = new Date('2027-01-01T12:00:00+05:30');

async function openProgress(page: import('@playwright/test').Page) {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: 'Personal progress' }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) await panel.locator('summary').click();
  return panel;
}

async function addSession(page: import('@playwright/test').Page, date: string, subject: string) {
  await followTab(page, 'History');
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add session' });
  await dialog.getByLabel('Subject', { exact: true }).fill(subject);
  await dialog.getByLabel('Minutes studied').fill('20');
  await dialog.getByLabel('Study date').fill(date);
  await dialog.getByRole('radio', { name: '3', exact: true }).press('Space');
  await dialog.getByRole('button', { name: 'Save session', exact: true }).click();
  await expect(dialog).toBeHidden();
}

test('V18-001 offers an opted-in private recap after a three-day gap without logging and hides it when opted out', async ({ page }) => {
  await page.clock.setFixedTime(fixedToday);
  await selectSample(page);
  await addSession(page, '2026-12-20', 'Fictional Oceanography');
  await addSession(page, '2026-12-24', 'Fictional Oceanography');
  await addSession(page, '2026-12-25', 'Fictional Oceanography');

  const progress = await openProgress(page);
  const recap = progress.getByRole('checkbox', { name: 'Offer a private return recap' });
  await expect(recap).not.toBeChecked();
  await recap.check();
  await progress.getByRole('button', { name: 'Save choices' }).click();
  await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();

  const saved = () => page.evaluate(() => new Promise<string>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onsuccess = () => resolve(JSON.stringify(read.result.data));
      read.onerror = () => reject(read.error);
      db.close();
    };
  }));
  const history = await saved();
  const before = await page.evaluate(() => localStorage.getItem('tally.data'));
  await expect(progress.getByRole('heading', { name: 'Private study recap' })).toBeVisible();
  await progress.getByRole('button', { name: 'Show private recap' }).click();
  await expect(progress.getByText(/after 3 calendar days with no saved sessions\./)).toBeVisible();
  await expect(progress.getByText(/Nothing is shared\./)).toBeVisible();
  expect(await saved()).toBe(history);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(before);

  await recap.uncheck();
  await progress.getByRole('button', { name: 'Save choices' }).click();
  await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
  await expect(progress.getByRole('heading', { name: 'Private study recap' })).toHaveCount(0);
  expect(await saved()).toBe(history);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(before);
});

test('a competing write removes a populated recap while preserving the disabled unsaved progress draft', async ({ page, context }) => {
  await page.clock.setFixedTime(fixedToday);
  await selectSample(page);
  await addSession(page, '2026-12-20', 'Fictional Oceanography');
  await addSession(page, '2026-12-24', 'Fictional Oceanography');
  await addSession(page, '2026-12-25', 'Fictional Oceanography');

  const progress = await openProgress(page);
  await progress.getByRole('checkbox', { name: 'Offer a private return recap' }).check();
  await progress.getByRole('button', { name: 'Save choices' }).click();
  await expect(progress.getByRole('status').filter({ hasText: 'Choices saved.' })).toBeVisible();
  await progress.getByRole('button', { name: 'Show private recap' }).click();
  await expect(progress.getByText(/after 3 calendar days with no saved sessions\./)).toBeVisible();

  const milestones = progress.getByRole('checkbox', { name: 'Show milestones' });
  await milestones.check(); // Keep this deliberately unsaved.

  const peer = await context.newPage();
  await peer.goto('/#/dashboard');
  await addSession(peer, '2026-12-26', 'Fictional peer entry');
  await expect(peer.getByRole('dialog')).toHaveCount(0);

  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('alert').filter({ hasText: 'These records could not be verified' })).toContainText('These records could not be verified');
  await expect(progress.getByRole('heading', { name: 'Private study recap' })).toHaveCount(0);
  await expect(progress.getByText(/after 3 calendar days with no saved sessions\./)).toHaveCount(0);
  await expect(milestones).toBeChecked();
  await expect(milestones).toBeDisabled();
});
