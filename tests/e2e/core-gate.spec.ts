import { openData } from './openData';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { historyH } from '../fixtures/history';
import { expect, SEED, test, followTab } from './fixtures';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const go = followTab;

async function evidence(page: Page, feature: string) {
  await page.evaluate(() => document.fonts.ready);
  const info = test.info();
  const name = `${feature}-${page.viewportSize()!.width}-${await page.locator('html').getAttribute('data-theme')}`;
  const path = info.outputPath(name + '.png');
  await page.screenshot({ path, animations: 'disabled' });
  await info.attach(name, { path, contentType: 'image/png' });
}

async function audit(page: Page, state: string) {
  const { violations, incomplete } = await new AxeBuilder({ page }).analyze();
  const path = test.info().outputPath(state + '.json');
  await writeFile(path, JSON.stringify({ violations, incomplete }));
  await test.info().attach(state, { path, contentType: 'application/json' });
  expect(violations).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`Gate 10 P0 ${theme}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
      await page.emulateMedia({ colorScheme: theme });
      await page.goto('/#/dashboard');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    });

    test('F5 sample, chart, preview, goal and reset', async ({ page }) => {
      const week = page.getByRole('region', { name: 'Your week' });
      await expect(week).toContainText('0%');
      await audit(page, 'empty');
      await go(page, 'History');
      await expect(page.getByRole('button', { name: 'Add your first session' })).toBeVisible();
      await go(page, 'Dashboard');
      if (theme === 'dark') {
        await button(page, 'Switch to light theme').click();
        await button(page, 'Switch to dark theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(button(page, 'Try sample data')).toBeEnabled();
      }
      await button(page, 'Try sample data').click();
      await expect(week).toContainText('30%');
      await expect(week).toContainText("You're 7 hours short of this week's target.");
      await expect(page.locator('.weakest')).toContainText(/Science.*1\/5/);
      await expect(page.locator('.focus')).toContainText('Science for 3 days');
      const bars = page.locator('details.subject-row > summary');
      await expect(bars).toHaveText([/English.*1 h/, /Maths.*1 h/, /Science.*1 h/]);
      await page.evaluate(() => scrollTo(0, 0));
      await evidence(page, 'F5');
      await audit(page, 'sample');
      await button(page, 'Edit goal').click();
      const dialog = page.getByRole('dialog');
      await dialog.getByLabel('Hours').fill('5');
      await expect(dialog).toContainText('After saving · 60%');
      await button(page, 'Save goal').click();
      await expect(week).toContainText('60%');
      await openData(page);
      await button(page, 'Clear all data').click();
      await dialog.getByRole('button', { name: 'Clear all data' }).click();
      await expect(week).toContainText('0%');
      await expect(bars).toHaveCount(0);
    });

    test('F1 F2 F3 F6 save, reload, edit and restore reminder', async ({ page }) => {
      const dialog = page.getByRole('dialog');
      const week = page.getByRole('region', { name: 'Your week' });
      const revision = page.getByRole('region', { name: 'Time to revise' });
      for (const date of ['2026-12-13', '2026-12-16']) {
        await button(page, 'Add session').click();
        if (date === '2026-12-13') {
          await button(page, 'Save session').click();
          await expect(dialog.getByLabel('Subject')).toBeFocused();
          await audit(page, 'validation');
        }
        await dialog.getByLabel('Subject').fill('Science');
        await dialog.getByLabel('Study date').fill(date);
        await dialog.getByLabel('Minutes studied').fill('30');
        await dialog.getByRole('radio', { name: '3', exact: true }).check({ force: true });
        if (date === '2026-12-13') await evidence(page, 'F1');
        await button(page, 'Save session').click();
        await expect(dialog).toBeHidden();
        if (date === '2026-12-13') await expect(revision).toContainText('Science for 3 days');
        else await expect(revision).toHaveCount(0);
      }
      await expect(week).toContainText("You're 9 hours short of this week's target.");
      await go(page, 'History');
      await page.reload();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('History');
      await expect(page.locator('main time')).toHaveText(['16 Dec 2026', '13 Dec 2026']);
      await evidence(page, 'F2');
      await page.getByRole('button', { name: /^Edit Science/ }).first().click();
      await dialog.getByLabel('Minutes studied').fill('45');
      await button(page, 'Save changes').click();
      await expect(dialog).toBeHidden();
      await go(page, 'Dashboard');
      await expect(week).toContainText('1 h 15 min');
      await expect(week).toContainText('12%');
      await expect(week).toContainText("You're 8 h 45 min short of this week's target.");
      await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75');
      await expect(page.locator('details.subject-row > summary')).toHaveText([/Science.*1 h 15 min/]);
      await expect(revision).toHaveCount(0);
      await go(page, 'History');
      const row = page.getByRole('main').getByRole('listitem').first();
      for (const choice of ['Keep session', 'Delete session']) {
        await expect(row).toContainText('45 min');
        await row.getByRole('button', { name: /^More actions/ }).click();
        await button(page, 'Delete session').click();
        if (choice === 'Keep session') {
          await expect(button(page, choice)).toBeFocused();
          await evidence(page, 'F3');
          await audit(page, 'confirmation');
        }
        await button(page, choice).click();
      }
      await expect(page.locator('main time')).toHaveText(['13 Dec 2026']);
      await go(page, 'Dashboard');
      await expect(week).toContainText("You're 9 h 30 min short of this week's target.");
      await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '30');
      await expect(revision).toContainText('Science for 3 days');
      await revision.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await evidence(page, 'F6');
    });

    test('F4 combine filters on H, clear and verify unchanged week', async ({ page }) => {
      const isMobile = page.viewportSize()!.width < 768;
      await page.evaluate(data => localStorage.setItem('tally.data', JSON.stringify(data)), { ...SEED, sessions: historyH });
      await page.reload();
      const progress = page.getByRole('progressbar');
      await expect(progress).toHaveAttribute('aria-valuenow', '135');
      await go(page, 'History');
      await page.getByRole('searchbox').fill('Algebra');
      if (isMobile) await page.getByRole('button', { name: /^Filters/ }).click();
      await page.getByRole('combobox', { name: 'Subject' }).selectOption({ label: 'Maths' });
      await page.getByLabel('From', { exact: true }).fill('2026-12-10');
      await page.getByLabel('To', { exact: true }).fill('2026-12-16');
      if (isMobile) await button(page, 'Show results').click();
      await expect(page.locator('.history-count')).toHaveText('1 match · 1 h');
      const rows = page.getByRole('main').getByRole('listitem');
      await expect(rows).toHaveText([/Maths.*Algebra.*60 min/]);
      await evidence(page, 'F4');
      await button(page, 'Clear all').click();
      await expect(rows).toHaveCount(4);
      await go(page, 'Dashboard');
      await expect(progress).toHaveAttribute('aria-valuenow', '135');
    });
  });
}

test('ST-10: mixed recovery survives reload with the original backup intact', async ({ page }) => {
  const valid = { ...historyH[0]!, minutes: 45 };
  const original = JSON.stringify({ ...SEED, sessions: [valid, { ...historyH[2]!, minutes: -1 }] });
  await page.addInitScript(value => {
    if (!localStorage.length) localStorage.setItem('tally.data', value);
  }, original);
  await page.goto('/#/history');
  await expect(page.getByRole('status')).toContainText(/1 recovered.*1 skipped/);
  await page.reload();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText([/Maths.*45 min/]);
  const saved = await page.evaluate(() => ({ ...localStorage }));
  expect(Object.keys(saved).sort()).toEqual(['tally.data', 'tally.recovery']);
  expect(saved['tally.recovery']).toBe(original);
  expect(JSON.parse(saved['tally.data']).sessions).toEqual([valid]);
});

test('NAV-04 MOB-08: both routes release tabs and reveal the final focused control', async ({ page }) => {
  await page.addInitScript(seed => localStorage.setItem('tally.data', JSON.stringify(seed)), { ...SEED, sessions: historyH });
  const { width } = page.viewportSize()!;
  for (const route of ['dashboard', 'history']) {
    for (const height of [559, 640]) {
      await page.setViewportSize({ width, height });
      await page.goto('/#/' + route);
      await page.evaluate(() => document.fonts.ready);
      await page.reload();
      if (height === 640) {
        await page.addStyleTag({ content: 'html{font-size:24px}' });
        await page.evaluate(() => dispatchEvent(new Event('resize')));
      }
      await expect(page.getByRole('button', { name: /timer/i })).toHaveCount(0);
      await expect(page.locator('a[href*="timer"]')).toHaveCount(0);
      const tabs = page.getByRole('banner');
      await expect(tabs).not.toHaveCSS('position', 'sticky');
      const last = page.locator('main button:visible, main summary:visible').last();
      await last.focus();
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await expect(last).toBeFocused();
      const bottom = width < 768 ? (await page.locator('.dock').boundingBox())!.y : height;
      const rect = (await last.boundingBox())!;
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.y + rect.height).toBeLessThanOrEqual(bottom);
      if (width === 320) {
        const nav = (await tabs.boundingBox())!;
        expect(nav.y + nav.height).toBeLessThanOrEqual(0);
      }
    }
  }
});
