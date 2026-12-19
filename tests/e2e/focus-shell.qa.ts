import type { Page } from '@playwright/test';
import { expect, primaryNavigation, test } from './fixtures';

const fixture = '/tests/e2e/fixtures/focus-shell.html';
const time = Date.UTC(2026, 11, 19, 4, 50);
const coreLinks = ['Home', 'Dashboard', 'History', 'Study tools'];
const noWrites = { storageSet: 0, storageRemove: 0, storageClear: 0, idbOpen: 0, idbDelete: 0 };

async function monitorStorage(page: Page) {
  await page.addInitScript(() => {
    const calls = { storageGet: 0, storageSet: 0, storageRemove: 0, storageClear: 0, idbOpen: 0, idbDelete: 0 };
    for (const [name, count] of [['getItem', 'storageGet'], ['setItem', 'storageSet'],
      ['removeItem', 'storageRemove'], ['clear', 'storageClear']] as const) {
      const original = Storage.prototype[name];
      Object.defineProperty(Storage.prototype, name, {
        configurable: true,
        value: function (this: Storage, ...args: unknown[]) {
          calls[count]++;
          return Reflect.apply(original, this, args);
        },
      });
    }
    for (const [name, count] of [['open', 'idbOpen'], ['deleteDatabase', 'idbDelete']] as const) {
      const original = IDBFactory.prototype[name];
      Object.defineProperty(IDBFactory.prototype, name, {
        configurable: true,
        value: function (this: IDBFactory, ...args: unknown[]) {
          calls[count]++;
          return Reflect.apply(original, this, args);
        },
      });
    }
    Object.defineProperty(window, '__focusShellBrowserCalls', { value: calls });
  });
}

const readStorageCalls = (page: Page) => page.evaluate(() => Reflect.get(window, '__focusShellBrowserCalls'));
const fixtureWrites = (page: Page) => page.evaluate(() => Reflect.get(window, '__focusShellFixtureWrites'));
const heading = (page: Page, name: string) => page.getByRole('main').getByRole('heading', { name, level: 1 });
const minutes = (page: Page) => page.getByLabel('Minutes studied');

test('normal App boot never exposes Focus, including explicit Focus hash and public navigation', async ({ page }) => {
  await monitorStorage(page);
  await page.goto('/#/focus');
  await expect(heading(page, 'Dashboard')).toBeVisible();
  await expect(heading(page, 'Focus')).toHaveCount(0);
  await expect((await primaryNavigation(page)).getByRole('link')).toHaveText([...coreLinks, 'About']);
  expect(await readStorageCalls(page)).toMatchObject(noWrites);
  expect(await fixtureWrites(page)).toBeUndefined();

  await page.goto('/#/home');
  const home = await primaryNavigation(page);
  await expect(home.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
  await expect(home.getByRole('link', { name: 'About', exact: true })).toBeVisible();
  await expect(home.getByRole('link', { name: 'Focus', exact: true })).toHaveCount(0);
  expect(await readStorageCalls(page)).toMatchObject(noWrites);

  // Even an injected capability belongs only to the study shell.
  await page.goto(`${fixture}#/about`);
  const fixturePublic = await primaryNavigation(page);
  await expect(fixturePublic.getByRole('link', { name: 'About', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(fixturePublic.getByRole('link', { name: 'Focus', exact: true })).toHaveCount(0);
  expect(await fixtureWrites(page)).toBe(0);
  // Home's existing read-only theme initialization is unrelated to Focus.
  expect(await readStorageCalls(page)).toMatchObject(noWrites);
});

test('fixture actual shell protects a dirty draft while preserving the temporary Focus run', async ({ page }) => {
  await page.clock.install({ time });
  await page.clock.pauseAt(time + 30_000);
  await monitorStorage(page);
  await page.goto(`${fixture}#/dashboard`);
  const nav = await primaryNavigation(page);
  await expect(nav.getByRole('link')).toHaveText([...coreLinks, 'Focus', 'About']);
  await nav.getByRole('link', { name: 'Focus', exact: true }).press('Enter');

  const main = page.getByRole('main');
  const focus = heading(page, 'Focus');
  const timer = main.getByRole('timer', { name: 'Remaining time' });
  const temporary = main.getByText(/Closing or refreshing this tab will lose/);
  const consent = main.getByRole('button', { name: 'Continue without saving' });
  await expect(page).toHaveURL(/#\/focus$/);
  await expect(focus).toBeFocused();
  await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(timer).toHaveCount(0);
  await expect(temporary).toBeVisible();
  await consent.press('Enter');
  await expect(focus).toBeFocused();
  await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(timer).toHaveText(/25:00/);
  await main.getByRole('button', { name: 'Start', exact: true }).press('Enter');
  await expect(main.getByRole('button', { name: 'Pause' })).toBeFocused();
  await page.clock.runFor(7000);
  await expect(timer).toHaveText(/24:53/);

  const studyNav = await primaryNavigation(page);
  await expect(studyNav.getByRole('link', { name: 'Focus', exact: true })).toHaveAttribute('aria-current', 'page');
  await studyNav.getByRole('link', { name: 'History', exact: true }).press('Enter');
  await expect(page).toHaveURL(/#\/history$/);
  await expect(heading(page, 'History')).toBeFocused();
  await page.clock.runFor(5000);
  await page.goBack();
  await expect(focus).toBeFocused();
  await expect(timer).toHaveText(/24:48/);
  await main.getByRole('button', { name: 'Pause' }).press('Enter');
  await expect(main.getByRole('button', { name: 'Resume' })).toBeFocused();

  await page.goForward();
  await expect(heading(page, 'History')).toBeFocused();
  await main.getByRole('button', { name: 'Add your first session' }).press('Enter');
  const editor = page.getByRole('dialog', { name: 'Add session' });
  const discard = page.getByRole('dialog', { name: 'Discard this session?' });
  await minutes(page).fill('45');
  await minutes(page).focus();
  await page.goBack();
  await expect(discard).toBeVisible();
  await expect(page).toHaveURL(/#\/history$/);
  const keep = discard.getByRole('button', { name: 'Keep editing' });
  await expect(keep).toBeFocused();
  await keep.press('Enter');
  await expect(editor).toBeVisible();
  await expect(minutes(page)).toHaveValue('45');
  await expect(minutes(page)).toBeFocused();
  await page.clock.runFor(10_000);
  await page.goBack();
  await expect(page).toHaveURL(/#\/history$/);
  await discard.getByRole('button', { name: 'Discard', exact: true }).press('Enter');
  await expect(page).toHaveURL(/#\/focus$/);
  await expect(editor).toHaveCount(0);
  await expect(focus).toBeFocused();
  await expect(timer).toHaveText(/24:48/);
  await expect(temporary).toBeVisible();
  await expect(main.getByRole('button', { name: 'Resume' })).toBeVisible();

  await page.goForward();
  await expect(heading(page, 'History')).toBeFocused();
  await expect(editor).toHaveCount(0);
  await page.goBack();
  await expect(focus).toBeFocused();
  await expect(timer).toHaveText(/24:48/);
  expect(await fixtureWrites(page)).toBe(0);
  expect(await readStorageCalls(page)).toEqual({ storageGet: 0, ...noWrites });

  await page.reload();
  await expect(focus).toBeFocused();
  await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(timer).toHaveCount(0);
  await expect(consent).toBeVisible();
  expect(await fixtureWrites(page)).toBe(0);
  expect(await readStorageCalls(page)).toEqual({ storageGet: 0, ...noWrites });
});
