import type { Page } from '@playwright/test';
import type { ProfileState } from '../../src/storage/profileModel';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

function savedRun(page: Page) {
  return page.evaluate(() => new Promise<ProfileState['focus']['run']>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onerror = () => reject(read.error);
      read.onsuccess = () => resolve(read.result.focus.run);
      db.close();
    };
  }));
}

for (const exit of ['Escape after denial', 'external native exit'] as const) {
  test(`F-013 ${exit} returns keyboard focus to Fullscreen and preserves the paused run`, async ({ page }) => {
    await selectSample(page);
    await followTab(page, 'Focus');
    await page.getByLabel('Duration (minutes)').fill('17');
    await button(page, 'Start').click();
    await button(page, 'Pause').click();
    const resume = button(page, 'Resume');
    await expect(resume).toBeEnabled();
    const timer = page.getByRole('timer', { name: 'Remaining time' });
    const remaining = await timer.innerText();
    const paused = await savedRun(page);
    expect(paused?.phase.resumedAt).toBeNull();

    if (exit === 'Escape after denial') {
      await page.evaluate(() => {
        Element.prototype.requestFullscreen = async () => {
          throw new DOMException('Denied', 'NotAllowedError');
        };
      });
    }
    const opener = button(page, 'Fullscreen');
    await opener.press('Enter');
    await expect(button(page, 'Exit fullscreen')).toBeVisible();
    if (exit === 'Escape after denial') {
      await expect(page.getByText(/Showing expanded focus view/)).toBeVisible();
      expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(true);
    } else {
      // The expanded CSS view alone cannot establish that the browser entered fullscreen.
      await expect.poll(() => timer.evaluate(node => document.fullscreenElement?.contains(node))).toBe(true);
    }

    // Move away from the toggle so retaining the original DOM focus cannot pass the test.
    await resume.focus();
    await expect(resume).toBeFocused();
    if (exit === 'Escape after denial') await page.keyboard.press('Escape');
    else await page.evaluate(() => document.exitFullscreen());

    await expect(opener).toBeFocused();
    await expect(button(page, 'Exit fullscreen')).toHaveCount(0);
    await expect(button(page, 'Quick settings')).toBeVisible();
    await expect(page.getByText(/Showing expanded focus view/)).toHaveCount(0);
    expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(true);
    await expect(resume).toBeEnabled();
    await expect(page).toHaveTitle(/^Paused Focus/);
    expect(await timer.innerText()).toBe(remaining);
    expect(await savedRun(page)).toEqual(paused);
  });
}
