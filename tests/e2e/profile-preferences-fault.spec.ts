import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

async function openPreferences(page: Page) {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: 'Preferences' }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) {
    await panel.locator('summary').first().click();
  }
  await expect(panel).toHaveJSProperty('open', true);
  return panel;
}

function snapshot(page: Page) {
  return page.evaluate(() => new Promise<{ row: string; original: string | null }>((resolve, reject) => {
    const open = indexedDB.open('tally.profile.v2');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('candidate').objectStore('candidate').get('current');
      read.onerror = () => reject(read.error);
      read.onsuccess = () => resolve({
        row: JSON.stringify(read.result), original: localStorage.getItem('tally.data'),
      });
      db.close();
    };
  }));
}

test('V17-002: quota failure keeps preferences editable and only a successful retry changes appearance', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  const original = await selectSample(page);
  const panel = await openPreferences(page);
  const html = page.locator('html');
  const choice = (name: string) => panel.getByRole('radio', { name, exact: true });
  const save = panel.getByRole('button', { name: 'Save preferences', exact: true });
  const success = panel.getByText('Preferences saved.', { exact: true });
  const before = await snapshot(page);
  expect(before.original).toBe(original);
  await expect(choice('System')).toBeChecked();
  await expect(choice('Standard')).toBeChecked();
  await choice('Dark').check();
  await choice('Compact').check();

  // Reject only selected-profile writes until the document reloads.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (this.transaction.db.name === 'tally.profile.v2' && this.name === 'candidate' && key === 'current') {
        document.documentElement.dataset.preferencesFault = 'quota';
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }
      return put.call(this, value, key);
    };
  });
  await save.click();
  await expect(html).toHaveAttribute('data-preferences-fault', 'quota');
  await expect(panel.getByRole('alert')).toContainText('Could not save preferences.');
  await expect(success).toHaveCount(0);
  await expect(choice('Dark')).toBeChecked();
  await expect(choice('Compact')).toBeChecked();
  await expect(save).toBeEnabled();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(html).toHaveAttribute('data-layout', 'standard');
  await choice('Light').check();
  await expect(choice('Light')).toBeChecked();
  expect(await snapshot(page)).toEqual(before);

  await page.reload();
  await openPreferences(page);
  await expect(choice('System')).toBeChecked();
  await expect(choice('Standard')).toBeChecked();
  await expect(success).toHaveCount(0);
  expect(await snapshot(page)).toEqual(before);

  await choice('Dark').check();
  await choice('Compact').check();
  await save.click();
  await expect(success).toBeVisible();
  await page.reload();
  await openPreferences(page);
  await expect(choice('Dark')).toBeChecked();
  await expect(choice('Compact')).toBeChecked();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-layout', 'compact');
  const after = await snapshot(page);
  expect(after.original).toBe(original);
  expect(JSON.parse(after.row).data.sessions).toEqual(JSON.parse(before.row).data.sessions);
});
