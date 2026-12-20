import type { Locator } from '@playwright/test';
import { expect, test } from './fixtures';

test('8B keyboard rehearsal from sample load through refresh', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.goto('/#/dashboard');
  const key = (value: string) => page.keyboard.press(value);
  async function tabTo(target: Locator) {
    await expect(target).toBeVisible();
    for (let i = 0; i < 50; i++) {
      if (await target.evaluate(el => el === document.activeElement)) return;
      await key('Tab');
    }
    throw new Error('Tab failed to reach ' + target);
  }
  async function activate(target: Locator) {
    await tabTo(target);
    await key('Enter');
  }
  const button = (name: string) => activate(page.getByRole('button', { name, exact: true }));
  async function go(name: string) {
    const menu = page.getByRole('button', { name: 'Open navigation' });
    if (await menu.isVisible()) await activate(menu);
    await activate(page.getByRole('navigation').getByRole('link', { name }));
  }
  async function type(field: string, value: string) {
    await tabTo(page.getByRole('dialog').getByLabel(field));
    await key('ControlOrMeta+a');
    await page.keyboard.type(value);
  }
  const week = page.getByRole('region', { name: 'Your week' });
  const reminder = page.locator('.focus');
  await button('Try sample data');
  await expect(week).toContainText('30%');
  await expect(reminder).toContainText('Science for 3 days');
  const original = await page.evaluate(() => localStorage.getItem('tally.data'));
  for (const [hours, percent] of [['12', '25%'], ['10', '30%']] as const) {
    await button('Edit goal');
    await type('Hours', hours);
    await button('Save goal');
    await expect(week).toContainText(percent);
    if (hours === '12') await expect(week).toContainText("You're 9 hours short of this week's target.");
  }
  await button('Add session');
  await type('Subject', 'Science');
  await type('Minutes studied', '0');
  await tabTo(page.getByRole('radio').first());
  await key('Space');
  for (let i = 0; i < 3; i++) await key('ArrowRight');
  await expect(page.getByRole('radio').nth(3)).toBeChecked();
  await button('Save session');
  await expect(page.getByLabel('Minutes studied')).toBeFocused();
  await type('Minutes studied', '30');
  await button('Save session');
  await expect(week).toContainText('35%');
  await expect(week).toContainText("You're 6 h 30 min short of this week's target.");
  await expect(reminder).toHaveCount(0);
  await go('History');
  await tabTo(page.getByRole('searchbox'));
  await page.keyboard.type('Science');
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await activate(rows.first().getByRole('button', { name: /^Edit Science/ }));
  await type('Minutes studied', '45');
  await button('Save changes');
  await expect(rows.first()).toContainText('45 min');
  await go('Dashboard');
  await expect(week).toContainText('3 h 45 min');
  await expect(week).toContainText('37%');
  await expect(week).toContainText("You're 6 h 15 min short of this week's target.");
  await expect(page.locator('details.subject-row > summary').filter({ hasText: 'Science' })).toContainText('1 h 45 min');
  await expect(page.locator('.weakest')).toContainText(/Science.*1\/5/);
  await expect(reminder).toHaveCount(0);
  await go('History');
  await expect(rows).toHaveCount(2);
  await activate(rows.first().getByRole('button', { name: /^More actions/ }));
  await button('Delete session');
  await expect(page.getByRole('button', { name: 'Keep session' })).toBeFocused();
  await button('Delete session');
  await expect(rows).toHaveCount(1);
  await go('Dashboard');
  await expect(reminder).toContainText('Science for 3 days');
  await go('History');
  await button('Clear all');
  await page.reload();
  await expect(rows).toHaveCount(3);
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
});
