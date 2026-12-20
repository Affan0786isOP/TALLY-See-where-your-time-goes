import { openData } from './openData';
import type { Page } from '@playwright/test';
import { expect, observeErrors, SEED, test } from './fixtures';

const PRIMARY = 'tally.data';
const BACKUP = 'tally.recovery';
const OLD = '{"note":"fictional previous recovery"}';
const NEW = '{"note":"fictional newer recovery"}';
const readRaw = (page: Page, key: string) => page.evaluate(name => localStorage.getItem(name), key);

test('an observed peer replacement prevents an incomplete-reset retry from deleting the newer recovery copy', async ({ page, problems }) => {
  const peer = await page.context().newPage();
  await observeErrors(peer, problems);
  await peer.addInitScript(({ primary, backup, raw, previous }) => {
    localStorage.setItem(primary, raw);
    localStorage.setItem(backup, previous);
  }, { primary: PRIMARY, backup: BACKUP, raw: JSON.stringify(SEED), previous: OLD });
  await peer.goto('/#/dashboard');
  await peer.getByRole('heading', { name: 'Dashboard' }).waitFor();
  await page.addInitScript(({ backup, previous, current }) => {
    addEventListener('storage', (event) => {
      if (event.isTrusted && event.storageArea === localStorage && event.key === backup
        && event.oldValue === previous && event.newValue === current) {
        document.documentElement.dataset.backupPeerObserved = 'true';
      }
    });
    const remove = Storage.prototype.removeItem;
    let first = true;
    Storage.prototype.removeItem = function (key) {
      if (this === localStorage && key === backup && first) {
        first = false;
        throw new DOMException('fixture removal denied once', 'SecurityError');
      }
      remove.call(this, key);
    };
  }, { backup: BACKUP, previous: OLD, current: NEW });
  await page.goto('/#/dashboard');
  const panel = page.getByRole('region', { name: 'Manage data' });
  await openData(page);
  await panel.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await page.getByRole('dialog', { name: 'Clear all data?' }).getByRole('button', { name: 'Clear all data', exact: true }).click();
  const retry = panel.getByRole('button', { name: 'Retry removing backup' });
  await expect(retry).toBeVisible();
  expect(await readRaw(peer, PRIMARY)).toBeNull();
  expect(await readRaw(peer, BACKUP)).toBe(OLD);

  await page.evaluate(({ key, previous }) => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (asked) {
      return this === localStorage && asked === key ? previous : get.call(this, asked);
    };
  }, { key: BACKUP, previous: OLD });
  await peer.evaluate(({ key, next }) => localStorage.setItem(key, next), { key: BACKUP, next: NEW });
  await expect(page.locator('html')).toHaveAttribute('data-backup-peer-observed', 'true');
  expect(await readRaw(page, BACKUP)).toBe(OLD);

  await retry.click();
  await expect(page.getByRole('status')).toContainText('Stored data changed. Reload before removing a backup.');
  await expect(retry).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Manage data' })).toBeFocused();
  expect(await readRaw(peer, BACKUP)).toBe(NEW);
  expect(await readRaw(peer, PRIMARY)).toBeNull();

  await page.reload();
  await expect(retry).toBeVisible();
  expect(await readRaw(page, BACKUP)).toBe(NEW);
  expect(await readRaw(page, PRIMARY)).toBeNull();
});
