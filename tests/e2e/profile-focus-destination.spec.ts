import type { Page } from '@playwright/test';
import type { ProfileState } from '../../src/storage/profileModel';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

async function snapshot(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const state = await new Promise<ProfileState>((resolve, reject) => {
        const read = db.transaction('candidate').objectStore('candidate').get('current');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
      return { sessions: state.data.sessions, focus: state.focus };
    } finally {
      db.close();
    }
  });
}

test('F-004 Dashboard opens the saved fullscreen destination and exiting preserves the active run and History', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const original = await selectSample(page);
  const before = await snapshot(page);
  await followTab(page, 'Focus');
  await button('Quick settings').click();
  const destination = page.getByLabel('Start from Dashboard');
  await destination.selectOption('fullscreen');
  await expect(destination).toHaveValue('fullscreen');
  await expect(destination).toBeEnabled();
  await page.reload();
  await button('Quick settings').click();
  await expect(destination).toHaveValue('fullscreen');
  await button('Close panel').click();
  await followTab(page, 'Dashboard');

  // Engines without the unprefixed API still exercise the fullscreenchange lifecycle.
  const native = await page.evaluate(() => {
    if (document.fullscreenEnabled && typeof Element.prototype.requestFullscreen === 'function'
      && typeof document.exitFullscreen === 'function') return true;
    const state: { active: Element | null } = { active: null };
    Object.defineProperties(document, {
      fullscreenEnabled: { value: true },
      fullscreenElement: { get: () => state.active },
    });
    Element.prototype.requestFullscreen = async function () {
      state.active = this;
      document.dispatchEvent(new Event('fullscreenchange'));
    };
    document.exitFullscreen = async () => {
      state.active = null;
      document.dispatchEvent(new Event('fullscreenchange'));
    };
    return false;
  });
  console.log('Fullscreen API', native ? 'native' : 'simulated');
  if (!native) test.info().annotations.push({ type: 'fullscreen', description: 'Simulated missing Fullscreen API' });

  await button('Start focus').click();
  await expect(page).toHaveURL(/#\/focus$/);
  const exit = button('Exit fullscreen');
  await expect(exit).toBeVisible();
  await expect.poll(() => exit.evaluate(node => document.fullscreenElement?.contains(node))).toBe(true);
  await expect(button('Pause')).toBeEnabled();
  const expanded = await snapshot(page);
  expect(expanded.focus.run?.id).toBeTruthy();
  expect(expanded.focus.run?.phase.resumedAt).toEqual(expect.any(Number));
  expect(expanded.focus.pending).toEqual(before.focus.pending);
  expect(expanded.sessions).toEqual(before.sessions);

  await exit.click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  await expect(button('Fullscreen')).toBeVisible();
  await expect(button('Fullscreen')).toBeFocused();
  await expect(button('Pause')).toBeEnabled();
  expect(await snapshot(page)).toEqual(expanded);
  await followTab(page, 'History');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(before.sessions.length);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
