import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

test('DP-36 only the first confirmed JSON backup requests persistence, never CSV or Cancel', async ({ page }) => {
  // Count synchronously in each document so a request before reload cannot
  // be mistaken for a request made by the next backup.
  await page.addInitScript(() => {
    const probe = window as Window & { persistRequests?: number };
    probe.persistRequests = 0;
    Object.defineProperty(navigator, 'storage', { configurable: true, value: {
      async persist() {
        probe.persistRequests = (probe.persistRequests ?? 0) + 1;
        return true;
      },
    } });
  });
  const requests = () => page.evaluate(() => (window as Window & { persistRequests?: number }).persistRequests);
  const data = page.getByRole('region', { name: 'Manage data' });
  const backUp = data.getByRole('button', { name: 'Back up', exact: true });
  const summary = page.getByRole('region', { name: 'Back up this device' });

  await selectSample(page);
  expect(await requests()).toBe(0);
  const csv = page.waitForEvent('download');
  await data.getByRole('button', { name: 'Export all 3 sessions as CSV' }).click();
  const exported = await csv;
  expect(exported.suggestedFilename()).toMatch(/\.csv$/);
  expect(await exported.failure()).toBeNull();
  expect(await requests()).toBe(0);

  await backUp.click();
  await summary.getByRole('button', { name: 'Cancel' }).click();
  await expect(summary).toBeHidden();
  expect(await requests()).toBe(0);

  const recorded = summary.locator('time');
  let firstStart = '';
  for (const first of [true, false]) {
    if (!first) await page.reload();
    await backUp.click();
    await expect(summary).toBeVisible();
    if (!first) await expect(recorded).toHaveAttribute('datetime', firstStart);
    expect(await requests()).toBe(0);
    const json = page.waitForEvent('download');
    await summary.getByRole('button', { name: 'Download', exact: true }).click();
    const backup = await json;
    expect(backup.suggestedFilename()).toMatch(/\.json$/);
    expect(await backup.failure()).toBeNull();
    await expect(summary.getByRole('status')).toContainText('Backup started');
    await expect(summary).toContainText('Last backup started on this device');
    if (first) firstStart = (await recorded.getAttribute('datetime'))!;
    else await expect(recorded).not.toHaveAttribute('datetime', firstStart);
    expect(await requests()).toBe(first ? 1 : 0);
  }
});
