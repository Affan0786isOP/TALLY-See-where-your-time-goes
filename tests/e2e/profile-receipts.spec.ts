import { test, expect, followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';
import type { ProfileState } from '../../src/storage/profileModel';

for (const fault of ['lost acknowledgement', 'different token', 'different timer'] as const) {
  test('Focus readback after ' + fault + ' never replays Start', async ({ page }) => {
    const legacy = await selectSample(page);
    await followTab(page, 'Focus');
    await page.evaluate(fault => {
      const put = IDBObjectStore.prototype.put;
      let attempts = 0;
      Object.defineProperty(window, 'profileAttempts', { get: () => attempts });
      IDBObjectStore.prototype.put = function (value: ProfileState, key?: IDBValidKey) {
        if (this.transaction.db.name !== 'tally.profile.v2') return put.call(this, value, key);
        attempts++;
        // Keep the planner's expected value intact. Substitute only the stored
        // copy to simulate a mismatched readback with the same revision.
        const copy = structuredClone(value);
        if (fault === 'different token') copy.receipts.at(-1)!.token = crypto.randomUUID();
        if (fault === 'different timer') copy.focus.run = { ...copy.focus.run!, id: crypto.randomUUID() };
        if (fault === 'lost acknowledgement') this.transaction.oncomplete = null;
        return put.call(this, copy, key);
      };
    }, fault);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    const pause = page.getByRole('button', { name: 'Pause', exact: true });
    if (fault === 'lost acknowledgement') {
      await expect(pause).toBeEnabled({ timeout: 12_000 });
    } else {
      await expect(page.getByRole('region', { name: 'Focus options' }).getByText(/Change unconfirmed/)).toBeVisible();
      await expect(page.getByRole('status').filter({ hasText: 'Change unconfirmed' })).toHaveCount(1);
      await expect(pause).toHaveCount(0);
    }
    await expect(page.getByText('Continue without saving')).toHaveCount(0);
    expect(await page.evaluate(() => Reflect.get(window, 'profileAttempts'))).toBe(1);
    await page.reload();
    await expect(pause).toBeEnabled();
    await followTab(page, 'History');
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(legacy);
  });
}
