import { expect, test } from '@playwright/test';

const fixture = '/tests/e2e/fixtures/focus-navigation.html';
const startTime = Date.UTC(2026, 11, 19, 4, 50);
const noStorageIo = { getItem: 0, setItem: 0, removeItem: 0, clear: 0, idbOpen: 0, idbDelete: 0 };

test('consented temporary Focus survives logical navigation, pause, and Back, but not a reload', async ({ page }) => {
  await page.clock.install({ time: startTime });
  await page.clock.pauseAt(startTime + 30_000);
  await page.addInitScript(() => {
    const calls = { getItem: 0, setItem: 0, removeItem: 0, clear: 0, idbOpen: 0, idbDelete: 0 };
    for (const name of ['getItem', 'setItem', 'removeItem', 'clear'] as const) {
      const method = Storage.prototype[name];
      Object.defineProperty(Storage.prototype, name, {
        configurable: true,
        value: function (this: Storage, ...args: unknown[]) {
          calls[name]++;
          return Reflect.apply(method, this, args);
        },
      });
    }
    for (const [method, count] of [['open', 'idbOpen'], ['deleteDatabase', 'idbDelete']] as const) {
      const original = IDBFactory.prototype[method];
      Object.defineProperty(IDBFactory.prototype, method, {
        configurable: true,
        value: function (this: IDBFactory, ...args: unknown[]) {
          calls[count]++;
          return Reflect.apply(original, this, args);
        },
      });
    }
    Object.defineProperty(window, '__temporaryFocusStorageCalls', { value: calls });
  });
  const getStorageCalls = () => page.evaluate(() => Reflect.get(window, '__temporaryFocusStorageCalls'));

  await page.goto(`${fixture}#/dashboard`);
  const nav = page.getByRole('navigation', { name: 'Fixture study navigation' });
  const main = page.getByRole('main');
  const heading = (name: string) => main.getByRole('heading', { level: 1, name });
  const timer = main.getByRole('timer', { name: 'Remaining time' });
  const consent = main.getByRole('button', { name: 'Continue without saving' });
  const warning = main.getByText(/Closing or refreshing this tab will lose/);

  await expect(heading('Dashboard')).toBeFocused();
  await main.getByRole('link', { name: 'Open Focus' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/focus$/);
  await expect(heading('Focus')).toBeFocused();
  await expect(warning).toBeVisible();
  await expect(timer).toHaveCount(0);
  await expect(main.getByRole('button', { name: 'Start', exact: true })).toHaveCount(0);

  await consent.focus();
  await page.keyboard.press('Enter');
  await expect(heading('Focus')).toBeFocused();
  await expect(timer).toHaveText(/25:00/);
  await expect(warning).toBeVisible();
  await expect(main.getByRole('button', { name: 'Pause' })).toHaveCount(0);
  await main.getByRole('button', { name: 'Start', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(main.getByRole('button', { name: 'Pause' })).toBeFocused();
  await page.clock.runFor(7000);
  await expect(timer).toHaveText(/24:53/);

  await nav.getByRole('link', { name: 'History' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/history$/);
  await expect(heading('History')).toBeFocused();
  await expect(timer).toHaveCount(0);
  await page.clock.runFor(5000);

  await nav.getByRole('link', { name: 'Focus' }).focus();
  await page.keyboard.press('Enter');
  await expect(heading('Focus')).toBeFocused();
  await expect(warning).toBeVisible();
  await expect(timer).toHaveText(/24:48/);
  await main.getByRole('button', { name: 'Pause' }).focus();
  await page.keyboard.press('Enter');
  await expect(main.getByRole('button', { name: 'Resume' })).toBeFocused();

  await nav.getByRole('link', { name: 'History' }).press('Enter');
  await expect(heading('History')).toBeFocused();
  await page.clock.runFor(10_000);
  await page.goBack();
  await expect(heading('Focus')).toBeFocused();
  await expect(main.getByRole('button', { name: 'Resume' })).toBeVisible();
  await expect(timer).toHaveText(/24:48/);
  await expect(warning).toBeVisible();
  expect(await getStorageCalls()).toEqual(noStorageIo);

  await page.reload();
  await expect(heading('Focus')).toBeFocused();
  await expect(consent).toBeVisible();
  await expect(timer).toHaveCount(0);
  expect(await getStorageCalls()).toEqual(noStorageIo);
});
