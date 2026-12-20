import { openData } from './openData';
import type { Page } from '@playwright/test';
import { sampleS } from '../fixtures/history';
import { expect, SEED, test } from './fixtures';

const sample = (page: Page) => page.getByRole('button', { name: 'Load sample data', exact: true });
const raw = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));

async function reset(page: Page) {
  await openData(page);
  await page.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Clear all data', exact: true }).click();
}

test('UX-07/14a: backup and Dark allow a single sample write and dates survive midnight', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T23:59:00+05:30'));
  await page.addInitScript(seed => {
    if (!localStorage.length) {
      localStorage.setItem('tally.recovery', 'original');
      localStorage.setItem('tally.data', JSON.stringify({ ...seed, theme: 'dark' }));
    }
  }, SEED);
  await page.goto('/#/dashboard');
  await openData(page);
  await expect(sample(page)).toBeEnabled();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'tally.data') sessionStorage.writes = String(Number(sessionStorage.writes ?? 0) + 1);
      write.call(this, key, value);
    };
  });
  await openData(page);
  await sample(page).click();
  const saved = await raw(page);
  expect(JSON.parse(saved!).theme).toBe('dark');
  expect(await page.evaluate(() => sessionStorage.writes)).toBe('1');
  expect(JSON.parse(saved!).sessions).toMatchObject(sampleS.map(({ subject, topic, minutes, confidence, studyDate }) =>
    ({ subject, topic, minutes, confidence, studyDate })));
  await page.clock.setFixedTime(new Date('2026-12-17T00:01:00+05:30'));
  await page.reload();
  await expect(page.locator('main')).toContainText('Science for 4 days');
  await openData(page);
  await expect(sample(page)).toBeDisabled();
  expect(await raw(page)).toBe(saved);
  expect(await page.evaluate(() => localStorage.getItem('tally.recovery'))).toBe('original');
});

test('UX-04: a new day at click time determines the sample dates, even with only a backup', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T23:59:00+05:30'));
  await page.addInitScript(() => localStorage.setItem('tally.recovery', 'untouched'));
  await page.goto('/#/dashboard');
  await openData(page);
  await expect(sample(page)).toBeEnabled();
  await expect(page.locator('body')).not.toContainText(/were cleared|reset incomplete/i);
  await page.clock.setFixedTime(new Date('2026-12-17T00:01:00+05:30'));
  await sample(page).click();
  expect(JSON.parse((await raw(page))!).sessions).toMatchObject([
    { studyDate: '2026-12-17' }, { studyDate: '2026-12-16' }, { studyDate: '2026-12-14' },
  ]);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '180');
  await expect(page.getByRole('region', { name: 'Time to revise' })).toContainText('Science for 3 days');
  await expect(page.locator('.weakest')).toContainText(/Science.*1\/5/);
  await expect(page.locator('.goal-card')).toContainText(/30%.*7 hours short of/);
  await expect(page.locator('details.subject-row > summary')).toHaveText([/English.*1 h/, /Maths.*1 h/, /Science.*1 h/]);
  expect(await page.evaluate(() => localStorage.getItem('tally.recovery'))).toBe('untouched');
});

test('a backup found on startup requires confirmation before removal', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tally.recovery', 'only copy'));
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: /retry removing backup/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => localStorage.getItem('tally.recovery'))).toBe('only copy');
  await page.getByRole('button', { name: /retry removing backup/i }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Clear all data' }).click();
  await expect(page.locator('#data-title')).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('tally.recovery'))).toBeNull();
});

test('ST-14: a backup changed during reset survives and stale sessions disappear', async ({ page }) => {
  await page.addInitScript(seed => {
    localStorage.setItem('tally.data', JSON.stringify(seed));
    localStorage.setItem('tally.recovery', 'old');
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function (name) {
      remove.call(this, name);
      if (name === 'tally.data') localStorage.setItem('tally.recovery', 'new');
    };
  }, { ...SEED, sessions: sampleS });
  await page.goto('/#/dashboard');
  await reset(page);
  expect(await raw(page)).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('tally.recovery'))).toBe('new');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText(/reset incomplete.*reload/i);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await openData(page);
  await expect(sample(page)).toBeDisabled();
});

test('UX-16: a rejected sample write leaves the app fresh for a retry', async ({ page }) => {
  await page.goto('/#/dashboard');
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'tally.data') {
        Storage.prototype.setItem = write;
        throw new DOMException('full', 'QuotaExceededError');
      }
      write.call(this, key, value);
    };
  });
  await openData(page);
  await sample(page).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
  expect(await raw(page)).toBeNull();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await openData(page);
  await sample(page).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '180');
  expect(JSON.parse((await raw(page))!).sessions).toHaveLength(3);
});

for (const key of ['tally.data', 'tally.recovery']) {
  test(`UX-17 / ST-14: reset handles removal failure on ${key}`, async ({ page }) => {
    const original = JSON.stringify({ ...SEED, sessions: sampleS, theme: 'dark', goalMinutes: 480 });
    await page.addInitScript(({ key, original }) => {
      localStorage.setItem('tally.data', original);
      localStorage.setItem('tally.recovery', 'backup');
      localStorage.setItem('other', 'untouched');
      const remove = Storage.prototype.removeItem;
      let fail = true;
      Storage.prototype.removeItem = function (name) {
        if (fail && name === key) {
          fail = false;
          throw new DOMException('blocked', 'SecurityError');
        }
        remove.call(this, name);
      };
    }, { key, original });
    await page.goto('/#/dashboard');
    await reset(page);
    expect(await page.evaluate(() => localStorage.getItem('tally.recovery'))).toBe('backup');
    if (key === 'tally.data') {
      expect(await raw(page)).toBe(original);
      await expect(page.getByRole('region', { name: 'Weakest subject', includeHidden: true })).toContainText('Science');
      await expect(page.getByRole('alert').first()).toBeVisible();
    } else {
      expect(await raw(page)).toBeNull();
      await expect(page.getByRole('region', { name: 'Weakest subject' })).toHaveCount(0);
      await expect(page.locator('body')).toContainText(/reset incomplete/i);
      await page.getByRole('button', { name: /retry removing backup/i }).click();
      expect(await page.evaluate(() => localStorage.getItem('tally.recovery'))).toBeNull();
      await openData(page);
      await expect(sample(page)).toBeEnabled();
    }
    expect(await page.evaluate(() => localStorage.getItem('other'))).toBe('untouched');
  });
}

for (const scenario of ['unreadable', 'unsupported', 'damaged with backup']) {
  test(`ST-04/13/15: samples cannot overwrite ${scenario} storage`, async ({ page }) => {
    const original = scenario === 'unsupported' ? JSON.stringify({ ...SEED, schemaVersion: 2 }) : '{"sessions":';
    await page.addInitScript(({ scenario, original }) => {
      localStorage.setItem('tally.data', original);
      localStorage.setItem('tally.recovery', 'original backup');
      if (scenario === 'unreadable') {
        Storage.prototype.getItem = () => { throw new DOMException('blocked', 'SecurityError'); };
      }
    }, { scenario, original });
    await page.goto('/#/dashboard');
    await openData(page);
    await expect(sample(page)).toBeDisabled();
    await expect(page.getByRole('progressbar')).toHaveCount(0);
    await reset(page);
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText(/read-only|unavailable/i);
    expect(await page.evaluate(() => [localStorage['tally.data'], localStorage['tally.recovery']]))
      .toEqual([original, 'original backup']);
  });
}
