import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

type Profile = {
  data: { sessions: { id: string; subject: string; minutes: number; studyDate: string }[] };
  focus: { pending: { review: { runId: string }; draft?: unknown; batch?: unknown }[] };
  credits?: { runId: string; sessionIds: string[] }[];
};

function readProfile(page: Page) {
  return page.evaluate(() => new Promise<Profile>((resolve, reject) => {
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

test('F-008: History counts toward the Focus daily cap and the corrected draft saves once at exactly 1,440 minutes', async ({ page }) => {
  const start = Date.parse('2026-12-19T12:00:00+05:30');
  await page.clock.setFixedTime(new Date(start));
  const original = await selectSample(page);
  const sessions = (await readProfile(page)).data.sessions;
  const subject = 'Fictional optics';
  const topic = 'Refraction';
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await followTab(page, 'Focus');
  await page.getByLabel('Duration (minutes)').fill('1');
  await button('Start').click();
  await expect(button('Pause')).toBeVisible();
  await page.clock.setFixedTime(new Date(start + 75_000));
  await page.reload();
  await button('Review').click();

  const date = page.getByLabel('Study date', { exact: true });
  const studyDate = await date.inputValue();
  expect(sessions.filter(row => row.studyDate === studyDate).map(row => row.minutes)).toEqual([60]);
  const minutes = page.getByLabel('Minutes', { exact: true });
  const subjectField = page.getByLabel('Subject', { exact: true });
  const topicField = page.getByLabel('Topic (optional)', { exact: true });
  const confidence = page.getByRole('radio', { name: '4', exact: true });
  const warning = page.getByRole('alert').filter({ hasText: 'Daily cap of 1,440 minutes exceeded' });
  await subjectField.fill(subject);
  await topicField.fill(topic);
  await confidence.check();
  // This duration is valid by itself. The sample's 60 minutes put it one minute over.
  await minutes.fill('1381');
  await expect(warning).toBeVisible();
  await expect(button('Review changes')).toBeDisabled();
  await expect(button('Save to History')).toHaveCount(0);
  await button('Keep draft').click();
  await expect(page.getByText('Draft saved. History is unchanged.').first()).toBeVisible();
  await page.reload();
  await button('Review').click();
  await expect(warning).toBeVisible();
  await expect(button('Review changes')).toBeDisabled();
  await expect(subjectField).toHaveValue(subject);
  await expect(topicField).toHaveValue(topic);
  await expect(confidence).toBeChecked();
  await expect(date).toHaveValue(studyDate);
  await expect(minutes).toHaveValue('1381');
  const draft = await readProfile(page);
  expect(draft.data.sessions).toEqual(sessions);
  expect(draft.credits ?? []).toEqual([]);
  expect(draft.focus.pending).toHaveLength(1);
  const pending = draft.focus.pending[0]!;
  expect(pending.draft).toBeDefined();
  expect(pending.batch).toBeUndefined();

  await minutes.fill('1380');
  await expect(warning).toHaveCount(0);
  await button('Review changes').click();
  await expect(page.getByRole('region', { name: 'Prepared study records' })).toContainText('1380 min');
  expect((await readProfile(page)).data.sessions).toEqual(sessions);
  await button('Save to History').click();
  await expect(page.getByText('Saved to History.').first()).toBeVisible();
  await followTab(page, 'History');
  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: subject })).toHaveCount(1);
  const saved = await readProfile(page);
  const added = saved.data.sessions.filter(row => row.subject === subject);
  expect(added).toEqual([expect.objectContaining({ subject, topic, studyDate, minutes: 1380, confidence: 4 })]);
  expect(saved.data.sessions.filter(row => row.subject !== subject)).toEqual(sessions);
  expect(saved.credits).toEqual([{ runId: pending.review.runId, sessionIds: [added[0]!.id] }]);
  expect(saved.focus.pending).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
