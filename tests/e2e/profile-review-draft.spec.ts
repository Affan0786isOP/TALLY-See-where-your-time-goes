import type { Page } from '@playwright/test';
import type { ProfileState } from '../../src/storage/profileModel';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

function readProfile(page: Page) {
  return page.evaluate(() => new Promise<ProfileState>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onerror = () => reject(read.error);
      read.onsuccess = () => resolve(read.result);
      db.close();
    };
  }));
}

test('F-007 Keep draft preserves edits and an excluded round across navigation and reload without History credit', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-19T12:00:00+05:30') });
  const original = await selectSample(page);
  const before = await readProfile(page);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const runFor = async (action: string, minutes: number) => {
    await button(action).click();
    await expect(button('Pause')).toBeEnabled();
    await page.clock.fastForward(minutes * 60_000);
  };
  await followTab(page, 'Focus');
  await page.getByText('Pomodoro', { exact: true }).click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await expect(button('Manual')).toBeVisible();
  await runFor('Start', 26);
  await runFor('Start break', 6);
  await runFor('Start focus', 12);
  await button('Finish').click();
  await button('Review').click();

  const second = page.getByRole('checkbox', { name: /^Round 2:/ });
  const subject = page.getByLabel('Subject', { exact: true });
  const topic = page.getByLabel('Topic (optional)', { exact: true });
  const minutes = page.getByLabel('Minutes', { exact: true });
  const rating = page.getByRole('radio', { name: '4', exact: true });
  await page.getByText('Separate', { exact: true }).click();
  await expect(subject).toHaveCount(2);
  await second.uncheck();
  await expect(minutes).toHaveValue('25');
  await subject.fill('Optics');
  await topic.fill('Thin lens diagrams');
  await minutes.fill('23');
  await rating.check();
  await page.keyboard.press('Escape');
  await expect(topic).toHaveCount(0);
  await button('Review').click();
  await expect(topic).toHaveValue('Thin lens diagrams');
  await button('Close panel').click();
  await followTab(page, 'History');
  await followTab(page, 'Focus');
  await button('Review').click();
  await expect(topic).toHaveValue('Thin lens diagrams');
  await expect(minutes).toHaveValue('23');
  await expect(second).not.toBeChecked();
  await expect(rating).toBeChecked();
  await button('Keep draft').click();
  await expect(page.getByText('Draft saved. History is unchanged.').first()).toBeVisible();
  const saved = await readProfile(page);
  expect(saved.focus.pending).toHaveLength(1);
  expect(saved.focus.pending[0]?.draft).toMatchObject({ view: 'separate', excluded: [2] });
  expect(saved.focus.pending[0]?.batch).toBeUndefined();
  expect(saved.data.sessions).toEqual(before.data.sessions);
  expect(saved.credits ?? []).toEqual([]);

  await followTab(page, 'Dashboard');
  await followTab(page, 'History');
  await page.reload();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
  await page.getByRole('link', { name: /Review Focus/ }).click();
  await button('Review').click();
  await expect(page.getByRole('radio', { name: 'Separate', exact: true })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^Round 1:/ })).toBeChecked();
  await expect(second).toBeVisible();
  await expect(second).not.toBeChecked();
  await expect(page.getByText(/^Included measured time:/)).toContainText('1500 sec (25 min proposed)');
  await expect(subject).toHaveValue('Optics');
  await expect(topic).toHaveValue('Thin lens diagrams');
  await expect(minutes).toHaveValue('23');
  await expect(rating).toBeChecked();
  await expect(button('Review changes')).toBeEnabled();
  await expect(button('Save to History')).toHaveCount(0);
  const reopened = await readProfile(page);
  expect(reopened.focus.pending).toEqual(saved.focus.pending);
  expect(reopened.data.sessions).toEqual(before.data.sessions);
  expect(reopened.credits ?? []).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
