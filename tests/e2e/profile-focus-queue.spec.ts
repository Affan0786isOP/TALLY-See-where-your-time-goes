import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';
import { isProfileFocus } from '../../src/storage/profileFocus';

const pending = Array.from({ length: 21 }, (_, index) => ({
  mode: 'countdown' as const,
  review: {
    runId: `fictional-review-${index + 1}`,
    checkElapsed: false,
    rounds: [{
      round: 1, activeMs: 60_000, endedAt: Date.UTC(2026, 11, 19, 10, index),
      studyDate: '2026-12-19', subject: `Fictional subject ${index + 1}`,
      topic: '', provenance: 'observed' as const, unfinished: false,
    }],
  },
}));

test('FT-13 the pending-review reminder starts at 20 without blocking a new timer or changing History', async ({ page }) => {
  expect(isProfileFocus({ run: null, pending })).toBe(true);
  await page.clock.install();
  const original = await selectSample(page);
  // Obtain actual timer receipts before inserting the boundary fixtures.
  await followTab(page, 'Focus');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeEnabled();
  await page.clock.fastForward(26 * 60_000);
  await expect(page.getByRole('button', { name: 'Review', exact: true })).toBeVisible();
  const originalSessions = JSON.parse(original!).sessions;

  for (const count of [19, 20, 21]) {
    await page.evaluate(async reviews => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('tally.profile.v2');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('candidate', 'readwrite');
          const store = tx.objectStore('candidate');
          const read = store.get('current');
          read.onsuccess = () => store.put({ ...read.result, focus: { run: null, pending: reviews } }, 'current');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
      } finally { db.close(); }
    }, pending.slice(0, count));
    await page.reload();
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    const selector = page.getByRole('combobox', { name: 'Pending review' });
    await expect(selector.locator('option')).toHaveCount(count);
    const oldest = selector.locator('option').first();
    await expect(oldest).toContainText('Fictional subject 1');
    if (count < 20) await expect(oldest).not.toContainText('Review or discard');
    else await expect(oldest).toContainText('Review or discard');
  }

  await page.getByRole('button', { name: 'New timer', exact: true }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await followTab(page, 'History');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(originalSessions.length);
  const state = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('tally.profile.v2');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{ data: { sessions: unknown[] }; focus: { pending: { review: { runId: string } }[] } }>((resolve, reject) => {
        const request = db.transaction('candidate').objectStore('candidate').get('current');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  });
  expect(state.data.sessions).toEqual(originalSessions);
  expect(state.focus.pending.map(item => item.review.runId)).toEqual(pending.map(item => item.review.runId));
});
