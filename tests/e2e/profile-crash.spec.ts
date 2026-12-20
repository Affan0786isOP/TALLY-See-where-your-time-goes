import { test } from '@playwright/test';
import { checkInterruptedReset, interruptReset, selectSample } from './profileCrashFixture';

// Only the standard Chromium projects run this spec. Crash the isolated
// renderer while retaining the context's real IndexedDB backing store.
for (const boundary of ['before commit', 'before readback'] as const) {
  test(`an interrupted reset preserves exactly one complete profile ${boundary}`, async ({ page, context }) => {
    const raw = await selectSample(page);
    const client = await interruptReset(page, boundary);
    const crash = page.waitForEvent('crash');
    void client.send('Page.crash').catch(() => {});
    await crash;
    await page.close();

    const recovered = await context.newPage();
    await checkInterruptedReset(recovered, boundary, raw);
  });
}
