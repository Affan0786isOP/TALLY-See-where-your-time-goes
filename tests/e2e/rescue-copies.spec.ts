import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const primary = '\n {"schemaVersion":9,"sessions":[{"subject":"Synthetic example"}]} \n';
const recovery = ' recovered copy 🚲\n\tbroken JSON \n';

test('unreadable Dashboard offers independent rescue downloads without changing stored text', async ({ page }) => {
  await page.addInitScript(({ primary, recovery }) => {
    localStorage.setItem('tally.data', primary);
    localStorage.setItem('tally.recovery', recovery);
  }, { primary, recovery });
  await page.goto('/#/dashboard');
  const section = page.getByRole('region', { name: 'Save a rescue copy' });
  await expect(section.getByRole('button', { name: /download/i })).toHaveCount(0);
  await section.getByRole('button', { name: 'Check for rescue copies' }).click();
  await expect(section).toContainText('This needs a newer version of Tally.');
  await expect(section).toContainText('This text cannot be restored in Tally.');
  await expect(section).toContainText('This is not a Tally backup.');
  for (const [source, label, raw] of [
    ['primary', 'Download main rescue text', primary],
    ['recovery', 'Download recovery rescue text', recovery],
  ] as const) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      section.getByRole('button', { name: label }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(new RegExp('^tally-rescue-' + source + '-[0-9-]+[.]txt$'));
    expect(await readFile(await download.path(), 'utf8')).toBe(raw);
    await expect(section.locator('[aria-live=polite]')).toHaveText('Rescue download started.');
  }
  expect(await page.evaluate(() => [localStorage.getItem('tally.data'), localStorage.getItem('tally.recovery')])).toEqual([primary, recovery]);
  await expect(page.getByRole('button', { name: 'Load sample data' })).toBeDisabled();
});

test('recovery copy remains discoverable when primary parses, and stale rescue is refused', async ({ page }) => {
  const valid = JSON.stringify({ schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'system' });
  await page.addInitScript(({ valid, recovery }) => {
    localStorage.setItem('tally.data', valid);
    localStorage.setItem('tally.recovery', recovery);
  }, { valid, recovery });
  await page.goto('/#/dashboard');
  const section = page.getByRole('region', { name: 'Save a rescue copy' });
  const check = section.getByRole('button', { name: 'Check for rescue copies' });
  await check.click();
  await expect(section).toContainText('No damaged text detected.');
  await page.evaluate(() => localStorage.setItem('tally.recovery', ' replacement text '));
  await section.getByRole('button', { name: 'Download recovery rescue text' }).click();
  await expect(section.locator('[aria-live=polite]')).toContainText('Check for rescue copies again.');
  await check.click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    section.getByRole('button', { name: 'Download recovery rescue text' }).click(),
  ]);
  expect(await readFile(await download.path(), 'utf8')).toBe(' replacement text ');
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(valid);
});
