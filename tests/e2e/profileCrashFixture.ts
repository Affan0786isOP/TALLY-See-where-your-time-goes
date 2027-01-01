import { expect, type Page } from '@playwright/test';

type Boundary = 'before commit' | 'before readback';

export async function waitForProfileDashboard(page: Page) {
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  await expect(page.locator('[data-lumi-avatar-ready]')).toHaveText('Lumi');
}

export async function selectSample(page: Page, settleDashboard = false) {
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  const raw = await page.evaluate(() => localStorage.getItem('tally.data'));
  expect(raw).toBeTruthy();
  await page.getByRole('button', { name: 'Local profiles', exact: true }).click();
  await page.getByRole('button', { name: 'Review local copy' }).click();
  await page.getByRole('button', { name: 'Create separate copy' }).click();
  if (settleDashboard) await expect(page.locator('[data-lumi-avatar-ready]')).toHaveText('Lumi');
  await page.getByRole('button', { name: 'Use separate profile' }).click();
  await expect(page.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  if (settleDashboard) await waitForProfileDashboard(page);
  return raw;
}

export async function interruptReset(page: Page, boundary: Boundary) {
  await page.getByRole('button', { name: 'Clear all data' }).click();
  const client = await page.context().newCDPSession(page);
  await page.evaluate(boundary => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      const request = put.call(this, value, key);
      if (this.transaction.db.name !== 'tally.profile.v2') return request;
      if (boundary === 'before commit') {
        request.addEventListener('success', () => {
          const keepAlive = () => { this.count().onsuccess = keepAlive; };
          keepAlive();
          console.info('reset barrier');
        });
      } else {
        this.transaction.addEventListener('complete', () => {
          // Prevent the application from observing completion until the crash.
          console.info('reset barrier');
        });
        this.transaction.oncomplete = null;
      }
      return request;
    };
  }, boundary);
  const reached = page.waitForEvent('console', event => event.text() === 'reset barrier');
  await page.getByRole('dialog').getByRole('button', { name: 'Clear all data' }).click();
  await reached;
  return client;
}

export async function checkInterruptedReset(recovered: Page, boundary: Boundary, raw: string | null) {
  await recovered.goto('/#/dashboard');
  await expect(recovered.getByRole('button', { name: /Local profiles .* Separate copy/ })).toBeVisible();
  const week = recovered.getByRole('region', { name: 'Your week' });
  await expect(week).toContainText(boundary === 'before commit' ? '30%' : '0 h of 10 h');
  expect(await recovered.evaluate(() => localStorage.getItem('tally.data'))).toBe(raw);
  const state = await recovered.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('tally.profile.v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<unknown>((resolve, reject) => {
        const read = db.transaction('candidate').objectStore('candidate').get('current');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
    } finally { db.close(); }
  });
  expect(state).toMatchObject(boundary === 'before commit'
    ? { stamp: { epoch: 0, revision: 0 }, receipts: [], data: { sessions: JSON.parse(raw!).sessions } }
    : { stamp: { epoch: 1, revision: 0 }, receipts: [{ effect: 'reset' }], data: { sessions: [] } });
}
