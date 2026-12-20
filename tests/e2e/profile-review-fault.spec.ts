import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

async function snapshot(page: Page) {
  return page.evaluate(() => new Promise<string>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onerror = () => reject(read.error);
      read.onsuccess = () => resolve(JSON.stringify(read.result));
      db.close();
    };
  }));
}

test('F-006/F-007: aborted Focus confirmation retains the prepared batch and retry credits it once after reload', async ({ page }) => {
  const start = Date.parse('2026-12-19T12:00:00+05:30');
  await page.clock.setFixedTime(new Date(start));
  const original = await selectSample(page);
  const subject = 'Fictional optics';
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const prepared = page.getByRole('region', { name: 'Prepared study records' });
  const saved = page.getByText('Saved to History.', { exact: true });
  await followTab(page, 'Focus');
  await page.getByLabel('Duration (minutes)').fill('1');
  await button('Start').click();
  await expect(button('Pause')).toBeVisible();
  await page.clock.setFixedTime(new Date(start + 75_000));
  await page.reload();
  await button('Review').click();
  await page.getByLabel('Subject', { exact: true }).fill(subject);
  await page.getByRole('radio', { name: '4', exact: true }).check();
  await button('Review changes').click();
  await expect(prepared).toContainText(subject);
  const before = await snapshot(page);
  const state = JSON.parse(before);
  expect(state.data.sessions).toEqual(JSON.parse(original!).sessions);
  expect(state.credits ?? []).toEqual([]);
  expect(state.focus.pending).toHaveLength(1);
  const [{ review, batch }] = state.focus.pending;
  expect(batch.entries).toEqual([expect.objectContaining({ subject, minutes: 1, confidence: 4 })]);

  // The request succeeds, but the transaction containing both History and the review rolls back.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      const request = put.call(this, value, key);
      if (this.transaction.db.name === 'tally.profile.v2' && this.name === 'candidate' && key === 'current') {
        IDBObjectStore.prototype.put = put;
        request.addEventListener('success', () => {
          this.transaction.abort();
          document.documentElement.dataset.reviewAborted = 'true';
        });
      }
      return request;
    };
  });
  await button('Save to History').click();
  await expect(page.locator('html')).toHaveAttribute('data-review-aborted', 'true');
  await expect(prepared.getByRole('alert')).toContainText('Could not save to History');
  await expect(saved).toHaveCount(0);
  expect(await snapshot(page)).toBe(before);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);

  await page.reload();
  await button('Review').click();
  await expect(prepared).toContainText(subject);
  await expect(prepared).toContainText('Confidence 4/5');
  await expect(button('Edit again')).toBeEnabled();
  expect(await snapshot(page)).toBe(before);
  await button('Save to History').click();
  await expect(saved.first()).toBeVisible();
  await followTab(page, 'History');
  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: subject })).toHaveCount(1);
  const after = JSON.parse(await snapshot(page));
  expect(after.data.sessions).toHaveLength(state.data.sessions.length + 1);
  expect(after.data.sessions).toEqual(expect.arrayContaining([...state.data.sessions, ...batch.entries]));
  expect(after.credits).toEqual([{ runId: review.runId, sessionIds: [batch.entries[0].id] }]);
  expect(after.focus.pending).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
