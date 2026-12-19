import type { Page } from '@playwright/test';
import { expect, observeErrors, SEED, test } from './fixtures';

const primary = 'tally.data';
const fixed = new Date('2026-12-19T12:00:00+05:30');
const reloadNotice = 'Saved data changed. Reload to review it before trying again.';
const form = (page: Page) => page.getByRole('dialog', { name: 'Add session' });
const readRaw = (page: Page) => page.evaluate((key) => localStorage.getItem(key), primary);

async function openPair(page: Page, problems: string[], suppressPrimaryEvents: boolean) {
  const peer = await page.context().newPage();
  await observeErrors(peer, problems);
  await peer.clock.setFixedTime(fixed);
  await peer.addInitScript(({ key, encoded }) => localStorage.setItem(key, encoded),
    { key: primary, encoded: JSON.stringify(SEED) });
  await peer.goto('/#/dashboard');
  await peer.getByRole('heading', { name: 'Dashboard' }).waitFor();

  await page.clock.setFixedTime(fixed);
  await page.addInitScript(({ key, suppress }) => window.addEventListener('storage', (event) => {
    if (!event.isTrusted || event.storageArea !== localStorage) return;
    document.documentElement.dataset.storageObserved = event.key ?? 'all';
    if (suppress && event.key === key) event.stopImmediatePropagation();
  }), { key: primary, suppress: suppressPrimaryEvents });
  await page.goto('/#/dashboard');
  return peer;
}

async function fillStudy(page: Page, subject: string) {
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const draft = form(page);
  await draft.getByLabel('Subject').fill(subject);
  await draft.getByLabel('Topic (optional)').fill('Fictional notes');
  await draft.getByLabel('Minutes studied').fill('15');
  await draft.getByRole('radio', { name: '3', exact: true }).press('Space');
  return draft;
}

for (const simulatedStaleRead of [true, false]) {
  test(simulatedStaleRead
    ? 'observed external data blocks an ordinary save even when the subsequent read is stale'
    : 'with the external event withheld, the ordinary raw comparison still refuses a stale save', async ({ page, problems }) => {
    const peer = await openPair(page, problems, !simulatedStaleRead);
    const draft = await fillStudy(page, 'Unsubmitted Biology');

    const prior = await readRaw(page);
    if (simulatedStaleRead) {
      // Only this synthetic tab returns its original primary bytes. The peer
      // and the real trusted storage event still observe the actual new value.
      await page.evaluate(({ key, raw }) => {
        const read = Storage.prototype.getItem;
        Storage.prototype.getItem = function (keyToRead) {
          return this === localStorage && keyToRead === key ? raw : read.call(this, keyToRead);
        };
      }, { key: primary, raw: prior });
    }
    const otherDraft = await fillStudy(peer, 'Saved Physics');
    await otherDraft.getByRole('button', { name: 'Save session' }).click();
    await expect(otherDraft).toHaveCount(0);
    const peerRaw = await readRaw(peer);
    expect(peerRaw).toContain('Saved Physics');
    await expect(page.locator('html')).toHaveAttribute('data-storage-observed', primary);
    expect(await readRaw(page)).toBe(simulatedStaleRead ? prior : peerRaw);
    await expect(page.getByText(reloadNotice)).toHaveCount(0);

    await draft.getByRole('button', { name: 'Save session' }).click();
    await expect(page.getByText(reloadNotice)).toBeVisible();
    await expect(draft.getByRole('alert')).toContainText('Your session could not be saved.');
    await expect(draft.getByLabel('Subject')).toHaveValue('Unsubmitted Biology');
    await expect(draft.getByLabel('Topic (optional)')).toHaveValue('Fictional notes');
    await expect(draft.getByLabel('Minutes studied')).toHaveValue('15');
    expect(await readRaw(peer)).toBe(peerRaw);

    await page.reload();
    expect(await readRaw(page)).toBe(peerRaw);
    const updated = await fillStudy(page, 'After reload');
    await updated.getByRole('button', { name: 'Save session' }).click();
    await expect(updated).toHaveCount(0);
    const finalRaw = await readRaw(page);
    expect(finalRaw).toContain('Saved Physics');
    expect(finalRaw).toContain('After reload');
  });
}

test('unrelated bytes, a repeated identical value and untrusted events do not block ordinary saves', async ({ page, problems }) => {
  const peer = await openPair(page, problems, false);
  const draft = await fillStudy(page, 'New Geography');
  await peer.evaluate((key) => {
    localStorage.setItem(key, localStorage.getItem(key)!);
    localStorage.setItem('unrelated-fixture', 'actual external change');
  }, primary);
  await expect(page.locator('html')).toHaveAttribute('data-storage-observed', 'unrelated-fixture');
  await page.evaluate((key) => {
    window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, key, newValue: null }));
  }, primary);
  await draft.getByRole('button', { name: 'Save session' }).click();
  await expect(draft).toHaveCount(0);
  expect(await readRaw(page)).toContain('New Geography');
  await expect(page.getByText(reloadNotice)).toHaveCount(0);
});
