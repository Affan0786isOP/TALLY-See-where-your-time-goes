import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

// FT-10 already exercises 45 and 100 seconds in focus-acceptance.spec.ts.
for (const [seconds, minutes] of [[29, 0], [30, 0], [59, 0], [60, 1], [89, 1], [90, 2]] as const) {
  test(`FT-10 stopwatch at ${seconds} seconds proposes ${minutes} min without crediting History`, async ({ page }) => {
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const baseline = Date.UTC(2026, 11, 19, 6);
    await page.clock.install({ time: baseline });
    const original = await selectSample(page);
    await followTab(page, 'Focus');
    await page.getByText('Stopwatch', { exact: true }).click();

    // Freeze wall and monotonic time so UI and storage latency cannot cross a boundary.
    await page.clock.pauseAt(baseline + 60_000);
    await button('Start').click();
    await expect(button('Pause')).toBeEnabled();
    await page.clock.fastForward(seconds * 1000);
    await button('Finish').click();
    await button('Review').click();
    await expect(page.getByText(`Included measured time: ${seconds} sec (${minutes} min proposed)`, { exact: true })).toBeVisible();
    if (minutes === 0) {
      await expect(page.getByText(/No eligible sessions to save/)).toBeVisible();
      await expect(button('Review changes')).toBeDisabled();
      await expect(page.getByLabel('Minutes')).toHaveCount(0);
    } else {
      await expect(page.getByLabel('Minutes')).toHaveValue(String(minutes));
    }
    await expect(button('Save to History')).toHaveCount(0);
    await button('Close panel').click();
    await followTab(page, 'History');
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
  });
}
