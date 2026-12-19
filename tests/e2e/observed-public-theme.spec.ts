import type { Page } from '@playwright/test';
import { expect, followTab, observeErrors, test } from './fixtures';

const primary = 'tally.data';
const fixed = new Date('2026-12-19T12:00:00+05:30');
const failure = 'Your theme choice could not be saved.';
const readRaw = (page: Page) => page.evaluate((key) => localStorage.getItem(key), primary);
const readBackup = (page: Page) => page.evaluate(() => localStorage.getItem('tally.recovery'));

async function addStudy(page: Page, subject: string) {
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const draft = page.getByRole('dialog', { name: 'Add session' });
  await draft.getByLabel('Subject').fill(subject);
  await draft.getByLabel('Minutes studied').fill('15');
  await draft.getByRole('radio', { name: '3', exact: true }).press('Space');
  await draft.getByRole('button', { name: 'Save session' }).click();
  await expect(draft).toHaveCount(0);
}

async function openPeer(page: Page, problems: string[]) {
  const peer = await page.context().newPage();
  await observeErrors(peer, problems);
  await peer.clock.setFixedTime(fixed);
  await peer.goto('/#/dashboard');
  await addStudy(peer, 'Existing Geography');
  return peer;
}

test('Home keeps theme in memory after a loaded tab observes a peer edit', async ({ page, problems }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  const peer = await openPeer(page, problems);
  await page.clock.setFixedTime(fixed);
  await page.addInitScript((key) => window.addEventListener('storage', (event) => {
    if (event.isTrusted && event.storageArea === localStorage && event.key === key) {
      document.documentElement.dataset.primaryObserved = 'yes';
    }
  }), primary);
  await page.goto('/#/dashboard');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  const prior = await readRaw(page);
  expect(prior).toContain('Existing Geography');
  await followTab(page, 'Home');
  await expect(page).toHaveURL(/#\/home$/);
  const switchToDark = page.getByRole('button', { name: 'Switch to dark theme' });
  await expect(switchToDark).toBeVisible();
  await page.evaluate(({ key, raw }) => {
    // Frozen bytes only in this tab; real storage events and the peer are live.
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (keyToRead) {
      return this === localStorage && keyToRead === key ? raw : read.call(this, keyToRead);
    };
  }, { key: primary, raw: prior });

  await addStudy(peer, 'Saved Physics on peer');
  const peerRaw = await readRaw(peer);
  expect(peerRaw).toContain('Saved Physics on peer');
  const peerBackup = await readBackup(peer);
  await expect(page.locator('html')).toHaveAttribute('data-primary-observed', 'yes');
  expect(await readRaw(page)).toBe(prior);

  await switchToDark.click();
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText(failure);
  expect(await readRaw(peer)).toBe(peerRaw);
  expect(await readBackup(peer)).toBe(peerBackup);
  await page.reload();
  expect(await readRaw(page)).toBe(peerRaw);
  await expect(switchToDark).toBeVisible(); // The unpersisted choice no longer applies.
});

test('a current public tab can still save only its theme preference without recovery', async ({ page, problems }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  const peer = await openPeer(page, problems);
  const prior = JSON.parse((await readRaw(peer))!);
  expect(prior.sessions[0].subject).toBe('Existing Geography');

  // Open Home directly to exercise the first public snapshot via recover(false).
  await page.goto('/#/home');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
  await expect(page.getByText(failure)).toHaveCount(0);
  expect(JSON.parse((await readRaw(page))!)).toEqual({ ...prior, theme: 'dark' });
  expect(await readBackup(page)).toBeNull();
});
