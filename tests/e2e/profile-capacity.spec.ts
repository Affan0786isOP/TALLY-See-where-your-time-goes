import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

for (const scenario of ['near quota', 'estimate rejected'] as const) {
  test(`restore capacity is advisory when ${scenario}`, async ({ page }, testInfo) => {
    await page.addInitScript(rejectEstimate => {
      Object.defineProperty(navigator, 'storage', {
        configurable: true,
        value: {
          async estimate() {
            if (rejectEstimate) throw new Error('Estimate unavailable');
            return { usage: 950_000, quota: 1_000_000 };
          },
        },
      });
    }, scenario === 'estimate rejected');

    const legacy = await selectSample(page);
    const data = page.getByRole('region', { name: 'Manage data' });
    await data.getByRole('button', { name: 'Back up', exact: true }).click();
    const summary = page.getByRole('region', { name: 'Back up this device' });
    const downloading = page.waitForEvent('download');
    await summary.getByRole('button', { name: 'Download', exact: true }).click();
    const file = await downloading;
    expect(await file.failure()).toBeNull();
    const backupPath = testInfo.outputPath('sample-backup.json');
    await file.saveAs(backupPath);
    await expect(summary).toContainText('Last backup started on this device');
    await summary.getByRole('button', { name: 'Cancel', exact: true }).click();

    const restore = page.getByRole('region', { name: 'Restore a Tally backup' });
    await restore.getByLabel('Backup file').setInputFiles(backupPath);
    await restore.getByRole('button', { name: 'Restore', exact: true }).click();
    await expect(restore.getByRole('heading', { name: 'Restore preview' })).toBeVisible();
    await expect(restore).toContainText(scenario === 'near quota' ? '80%' : 'Storage capacity is unknown');
    await restore.getByLabel('I understand this replaces the data on this device with this backup.').check();
    await Promise.all([
      page.waitForEvent('load'),
      restore.getByRole('button', { name: 'Replace with this backup', exact: true }).click(),
    ]);
    await expect(data.getByRole('button', { name: 'Undo last restore', exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(legacy);
  });
}
