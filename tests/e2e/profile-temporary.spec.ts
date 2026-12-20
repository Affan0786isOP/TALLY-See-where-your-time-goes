import { expect, test, type Page } from '@playwright/test';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function abortProfilePutWithQuota(page: Page) {
  await page.evaluate(() => {
    const originalPut = IDBObjectStore.prototype.put;
    (window as unknown as { __restoreProfilePut?: () => void }).__restoreProfilePut = () => {
      IDBObjectStore.prototype.put = originalPut;
    };
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (this.transaction.db.name === 'tally.profile.v2') {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }
      return originalPut.call(this, value, key);
    };
  });
}

test('quota abort offers temporary session, runs without saving, loses timer on reload, and leaves History unchanged', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await abortProfilePutWithQuota(page);

  await button(page, 'Start').click();
  await expect(page.getByRole('heading', { name: 'Temporary session' })).toBeVisible();
  await expect(button(page, 'Continue without saving')).toBeVisible();
  await expect(button(page, 'Retry')).toBeVisible();

  await button(page, 'Continue without saving').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await expect(page.getByText(/Temporary session\. Closing or refreshing this tab will lose your timer\./)).toBeVisible();

  await followTab(page, 'History');
  await expect(page.getByRole('complementary', { name: 'Focus timer' })).toContainText('Temporary session');
  await button(page, 'Pause').click();
  await followTab(page, 'Focus');
  await expect(button(page, 'Resume')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Start')).toBeVisible();
  await expect(button(page, 'Pause')).toHaveCount(0);

  await followTab(page, 'History');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
});

test('Retry after removing quota fault starts a persistent timer', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await abortProfilePutWithQuota(page);

  await button(page, 'Start').click();
  await expect(page.getByRole('heading', { name: 'Temporary session' })).toBeVisible();
  await expect(button(page, 'Retry')).toBeVisible();

  await page.evaluate(() => {
    (window as unknown as { __restoreProfilePut?: () => void }).__restoreProfilePut?.();
  });
  await button(page, 'Retry').click();

  await expect(button(page, 'Pause')).toBeVisible();
  await expect(page.getByText(/Temporary session/)).toHaveCount(0);

  await page.reload();
  await expect(button(page, 'Pause')).toBeVisible();
});

test('a saved timer appearing before consent prevents temporary start', async ({ page, context }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await abortProfilePutWithQuota(page);
  await button(page, 'Start').click();
  await expect(button(page, 'Continue without saving')).toBeVisible();
  const peer = await context.newPage();
  await peer.goto('/#/focus');
  await button(peer, 'Start').click();
  await expect(button(peer, 'Pause')).toBeVisible();
  await button(page, 'Continue without saving').click();
  await expect(page.getByText(/Unable to verify the saved timer/).first()).toBeVisible();
  await expect(button(page, 'Pause')).toHaveCount(0);
  await peer.reload();
  await expect(button(peer, 'Pause')).toBeVisible();
});

test('a failed pause retries the original action without counting the wait', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await abortProfilePutWithQuota(page);
  await button(page, 'Pause').click();
  await expect(page.getByRole('alert')).toContainText('Timer change not saved');
  await expect(button(page, 'Continue without saving')).toHaveCount(0);
  await expect(page).toHaveTitle(/^Pause not saved /);
  const frozen = await page.title();
  await page.clock.setFixedTime(new Date(Date.now() + 31 * 60_000));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page).toHaveTitle(frozen);
  await page.evaluate(() => {
    (window as unknown as { __restoreProfilePut?: () => void }).__restoreProfilePut?.();
  });
  await button(page, 'Retry').click();
  await expect(button(page, 'Resume')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Resume')).toBeVisible();
  await expect(page).toHaveTitle(/^Paused Focus (25:00|24:\d{2})/);
});

test('a failed pause cannot be retried again after a peer commits', async ({ page, context }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeEnabled();
  await abortProfilePutWithQuota(page);
  await button(page, 'Pause').click();
  await expect(button(page, 'Retry')).toBeVisible();
  const peer = await context.newPage();
  await peer.goto('/#/focus');
  await button(peer, 'Finish').click();
  await expect(button(peer, 'Review')).toBeVisible();
  await button(page, 'Retry').click();
  await expect(page.getByRole('status').filter({ hasText: 'Change unconfirmed' })).toBeVisible();
  await expect(button(page, 'Retry')).toHaveCount(0);
  await page.reload();
  await expect(button(page, 'Review')).toBeVisible();
  await expect(button(page, 'Resume')).toHaveCount(0);
});
