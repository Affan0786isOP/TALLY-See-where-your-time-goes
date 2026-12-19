import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { filterExample } from '../fixtures/filters';
import { historyH } from '../fixtures/history';
import { SEED, expect, test, followTab } from './fixtures';

const NOW = new Date('2026-12-16T12:00:00+05:30');
const RANGE_ERROR = 'Start date must be on or before end date.';
const NO_MATCH = 'No matching sessions. Try another subject or date range.';

async function start(page: Page, sessions = historyH, theme = 'light', now = NOW) {
  await page.clock.setFixedTime(now);
  await page.addInitScript(
    ([key, v]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, v); },
    ['tally.data', JSON.stringify({ ...SEED, theme, sessions })] as const,
  );
  await page.goto('/#/history');
}

const rows = (page: Page) => page.getByRole('main').getByRole('listitem');
const days = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 });
const count = (page: Page) => page.locator('.history-count');
const isPhone = (page: Page) => page.viewportSize()!.width < 768;
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const sheet = (page: Page) => page.getByRole('dialog', { name: 'Filters' });
const search = (page: Page) => page.getByRole('searchbox', { name: 'Search subject or topic' });

interface Fields { subject?: string; from?: string; to?: string }

// Fills the layout's own controls: inline fields on a laptop, the Filters sheet on a phone.
async function setFilters(page: Page, { subject, from, to }: Fields) {
  const phone = isPhone(page);
  if (phone) await page.getByRole('button', { name: /^Filters/ }).click();
  const scope = phone ? sheet(page) : page.getByRole('search', { name: 'Filter history' });
  if (subject !== undefined) await scope.getByRole('combobox', { name: 'Subject' }).selectOption({ label: subject });
  if (from !== undefined) await scope.getByLabel('From', { exact: true }).fill(from);
  if (to !== undefined) await scope.getByLabel('To', { exact: true }).fill(to);
  if (phone) await sheet(page).getByRole('button', { name: 'Show results' }).click();
}
const clearAll = (page: Page) => page.getByRole('button', { name: 'Clear all' }).first().click();

test('F4-01: choosing Maths lists the three Maths sessions', async ({ page }) => {
  await start(page);
  await setFilters(page, { subject: 'Maths' });
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).filter({ hasText: 'Science' })).toHaveCount(0);
  await expect(count(page)).toHaveText('3 matches · 1 h 50 min');
});

test('F4-02: the range 13–15 Dec includes both boundary days', async ({ page }) => {
  await start(page);
  await setFilters(page, { from: '2026-12-13', to: '2026-12-15' });
  await expect(days(page)).toHaveText(['15 Dec 2026', '13 Dec 2026']);
  await expect(rows(page)).toHaveText([/Geometry/, /Motion/]);
  await expect(count(page)).toHaveText('2 matches · 1 h 15 min');
});

test('F4-03/09/10: search ignores case and surrounding spaces', async ({ page }) => {
  await start(page);
  for (const q of ['algebra', 'ALGEBRA', '  algebra  ']) {
    await search(page).fill(q);
    await expect(rows(page)).toHaveText([/Algebra.*60 min/, /Algebra.*20 min/]);
  }
  await search(page).fill('scien');
  await expect(rows(page)).toHaveText([/Science.*Motion/]);
});

test('F4-04: Maths, 10–16 Dec and Algebra leave only the 16 Dec Algebra session of 60 min', async ({ page }) => {
  await start(page);
  await search(page).fill('Algebra');
  await setFilters(page, { subject: 'Maths', from: '2026-12-10', to: '2026-12-16' });
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('60 min');
  await expect(days(page)).toHaveText(['Today · 16 Dec 2026']);
  await expect(count(page)).toHaveText('1 match · 1 h');
  await expect(page.locator('.history-total')).toHaveText('Matched time · 1 h');
});

test('F4-05: the combined filters leave the full week available to entry', async ({ page }) => {
  await start(page);
  await search(page).fill('Algebra');
  await setFilters(page, { subject: 'Maths', from: '2026-12-10', to: '2026-12-16' });
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Add session' })).toContainText('This week · 2 h 15 min of 10 h');
});

test('F4-07: a search that matches nothing explains it', async ({ page }) => {
  await start(page);
  await search(page).fill('History');
  await expect(rows(page)).toHaveCount(0);
  await expect(page.getByText(NO_MATCH)).toBeVisible();
});

test('F4-11: spaces alone restrict nothing and show no filter summary', async ({ page }) => {
  await start(page);
  await search(page).fill('   ');
  await expect(rows(page)).toHaveCount(4);
  await expect(count(page)).toHaveText('4 sessions');
  await expect(page.getByRole('button', { name: 'Clear all' })).toHaveCount(0);
});

test('F4-12: no match offers Clear all, which restores every record and empties the search', async ({ page }) => {
  await start(page);
  await search(page).fill('Biology');
  await expect(page.getByText(NO_MATCH)).toBeVisible();
  await clearAll(page);
  await expect(rows(page)).toHaveCount(4);
  await expect(search(page)).toHaveValue('');
  await expect(search(page)).toBeFocused();
  await expect(page.getByText(NO_MATCH)).toHaveCount(0);
});

test('F4-08: an inverted range keeps the last valid results, explains itself and recovers when fixed', async ({ page }) => {
  await start(page);
  await setFilters(page, { subject: 'Maths' });
  const phone = isPhone(page);
  if (phone) await page.getByRole('button', { name: /^Filters/ }).click();
  const scope = phone ? sheet(page) : page.getByRole('search', { name: 'Filter history' });
  await scope.getByLabel('From', { exact: true }).fill('2026-12-16');
  await scope.getByLabel('To', { exact: true }).fill('2026-12-13');
  await expect(scope.getByRole('alert')).toHaveText(RANGE_ERROR);
  await expect(scope.getByLabel('To', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await expect(scope.getByLabel('To', { exact: true })).toHaveAccessibleDescription(new RegExp(RANGE_ERROR.replace('.', '\\.')));
  if (phone) {
    // The sheet does not apply an invalid draft and keeps the list behind it unchanged.
    await scope.getByRole('button', { name: 'Show results' }).click();
    await expect(sheet(page)).toBeVisible();
    await expect(scope.getByLabel('From', { exact: true })).toBeFocused();
    await scope.getByRole('button', { name: 'Cancel' }).click();
  }
  // Inline, the valid From 16 Dec stays applied; the sheet's draft never was, so Maths alone remains.
  await expect(rows(page)).toHaveCount(phone ? 3 : 1);
  await expect(count(page)).toHaveText(phone ? '3 matches · 1 h 50 min' : '1 match · 1 h');
  if (phone) {
    await page.getByRole('button', { name: /^Filters/ }).click();
    await scope.getByLabel('From', { exact: true }).fill('2026-12-16');
  }
  await scope.getByLabel('To', { exact: true }).fill('2026-12-16');
  await expect(scope.getByRole('alert')).toHaveCount(0);
  if (phone) await scope.getByRole('button', { name: 'Show results' }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(count(page)).toHaveText('1 match · 1 h');
});

test('F4-13/14: an edit leaves two matches and clearing restores all four updated records', async ({ page }) => {
  await start(page);
  await setFilters(page, { subject: 'Maths' });
  await rows(page).first().getByRole('button', { name: /^Edit/ }).click();
  const form = page.getByRole('dialog', { name: 'Edit session' });
  await form.getByLabel('Subject').fill('Science');
  await form.getByLabel('Minutes studied').fill('90');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(form).toBeHidden();
  await expect(rows(page)).toHaveText([/Maths.*Geometry.*30 min/, /Maths.*Algebra.*20 min/]);
  await expect(count(page)).toHaveText('2 matches · 50 min');
  // The filter itself survived the edit.
  if (isPhone(page)) await expect(page.getByText('Maths').first()).toBeVisible();
  else await expect(page.getByRole('combobox', { name: 'Subject' })).toHaveValue('Maths');
  await clearAll(page);
  await expect(rows(page)).toHaveCount(4);
  await expect(rows(page).first()).toContainText(/Science.*Algebra.*90 min/);
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Add session' })).toContainText('This week · 2 h 45 min of 10 h');
});

test('F4-06: Clear all after combined criteria brings back all four, with the unfiltered count', async ({ page }) => {
  await start(page);
  await search(page).fill('Algebra');
  await setFilters(page, { subject: 'Maths', from: '2026-12-10', to: '2026-12-16' });
  await expect(rows(page)).toHaveCount(1);
  await clearAll(page);
  await expect(rows(page)).toHaveCount(4);
  await expect(count(page)).toHaveText('4 sessions');
  await expect(search(page)).toHaveValue('');
  if (!isPhone(page)) {
    await expect(page.getByRole('combobox', { name: 'Subject' })).toHaveValue('');
    await expect(page.getByLabel('From', { exact: true })).toHaveValue('');
    await expect(page.getByLabel('To', { exact: true })).toHaveValue('');
  }
});

test('4.5: Maths on 16–17 Dec in the five-record example matches 70 min', async ({ page }) => {
  await start(page, filterExample, 'light', new Date('2026-12-17T12:00:00+05:30'));
  await setFilters(page, { subject: 'Maths', from: '2026-12-16', to: '2026-12-17' });
  await expect(rows(page)).toHaveText([/Algebra.*45 min/, /Geometry.*25 min/]);
  await expect(count(page)).toHaveText('2 matches · 1 h 10 min');
});

test('filters survive entering a session and being removed from view, and clear on a fresh load', async ({ page }) => {
  await start(page);
  await setFilters(page, { subject: 'Maths' });
  await page.getByRole('button', { name: 'Add session', exact: true }).first().click();
  await page.getByRole('dialog', { name: 'Add session' }).getByRole('button', { name: 'Cancel' }).click();
  await expect(rows(page)).toHaveCount(3);
  await page.reload();
  await expect(rows(page)).toHaveCount(4);
});

test('deleting a visible match moves focus to the next displayed row, not a hidden one', async ({ page }) => {
  await start(page);
  await setFilters(page, { subject: 'Maths' });
  const first = rows(page).first();
  await first.getByRole('button', { name: /^More actions/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Delete/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Delete/ }).click();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first().getByRole('button', { name: /^Edit/ })).toBeFocused();
});

test('MOB-F4: at the project width one filter set narrows then clears, and every control fits', async ({ page }) => {
  await start(page);
  await search(page).fill('Algebra');
  await setFilters(page, { subject: 'Maths', from: '2026-12-10', to: '2026-12-16' });
  await expect(rows(page)).toHaveCount(1);
  expect(await noOverflow(page)).toBe(true);
  await clearAll(page);
  await expect(rows(page)).toHaveCount(4);
  expect(await noOverflow(page)).toBe(true);
  for (const target of [search(page), page.getByRole('button', { name: /^Filters/ })]) {
    if (!isPhone(page) && (await target.count()) === 0) continue;
    const box = (await target.first().boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
});

test('phone sheet: preview, Cancel restores, Escape cancels, nothing applies until Show results', async ({ page }) => {
  test.skip(!isPhone(page), 'phone layout only');
  await start(page);
  await setFilters(page, { subject: 'Maths' });
  const opener = page.getByRole('button', { name: /^Filters/ });
  await opener.click();
  await expect(sheet(page)).toBeVisible();
  const subject = sheet(page).getByRole('combobox', { name: 'Subject' });
  await expect(subject).toHaveValue('Maths');
  await subject.selectOption({ label: 'Science' });
  await expect(sheet(page).locator('.filters-preview')).toHaveText('1 match · 45 min');
  await expect(rows(page)).toHaveCount(3); // draft not applied yet
  await sheet(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet(page)).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(rows(page)).toHaveCount(3);
  await opener.click();
  await expect(subject).toHaveValue('Maths');
  await subject.selectOption({ label: 'Science' });
  await page.keyboard.press('Escape');
  await expect(sheet(page)).toBeHidden();
  await expect(rows(page)).toHaveCount(3);
  // The active criteria sit above the results while the sheet is closed.
  await expect(page.locator('.filters-active')).toContainText('Maths');
  for (const control of [opener, page.getByRole('button', { name: 'Clear all' })]) {
    expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('phone sheet: Tab and Shift+Tab stay in Filters after clicking non-focusable content', async ({ page }) => {
  test.skip(!isPhone(page), 'phone layout only');
  await start(page);
  const opener = page.getByRole('button', { name: 'Filters' });
  const dialog = sheet(page);
  const first = dialog.getByRole('button', { name: 'Cancel' });
  const last = dialog.getByRole('button', { name: 'Clear all' });
  const title = dialog.getByRole('heading', { name: 'Filters' });
  const preview = dialog.locator('.filters-preview');

  await opener.click();
  await expect(first).toBeFocused();
  await title.click();
  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await preview.click();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();

  await first.click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.click();
  await title.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('an unapplied phone draft survives resizing to a laptop and back without being applied', async ({ page }) => {
  test.skip(!isPhone(page), 'starts from the phone layout');
  await start(page);
  await page.getByRole('button', { name: /^Filters/ }).click();
  await sheet(page).getByRole('combobox', { name: 'Subject' }).selectOption({ label: 'Science' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(sheet(page)).toHaveCount(0);
  await expect(rows(page)).toHaveCount(4);
  await expect(page.getByRole('combobox', { name: 'Subject' })).toHaveValue('');
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(sheet(page)).toBeVisible();
  await expect(sheet(page).getByRole('combobox', { name: 'Subject' })).toHaveValue('Science');
  await sheet(page).getByRole('button', { name: 'Show results' }).click();
  await expect(rows(page)).toHaveCount(1);
});

test('new inline criteria supersede a pending phone draft after resize', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await start(page);
  await page.getByRole('button', { name: /^Filters/ }).click();
  await sheet(page).getByRole('combobox').selectOption({ label: 'Science' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(search(page)).toBeFocused();
  await setFilters(page, { subject: 'Maths' });
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(page.getByRole('button', { name: /^Filters/ })).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  await expect(rows(page)).toHaveCount(3);
});

test('invalid inline dates remain correctable on phone without changing results', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await start(page);
  await setFilters(page, { from: '2026-12-16', to: '2026-12-13' });
  await expect(rows(page)).toHaveCount(1);
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(page.getByRole('alert')).toHaveText(RANGE_ERROR);
  await setFilters(page, { to: '2026-12-16' });
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(rows(page)).toHaveCount(1);
});

test('4.3: applied filters survive a round trip to Dashboard', async ({ page }) => {
  await start(page);
  await search(page).fill('Algebra');
  await setFilters(page, { subject: 'Maths', from: '2026-12-10' });
  await followTab(page, 'Dashboard');
  await expect(search(page)).toHaveCount(0);
  await followTab(page, 'History');
  await expect(search(page)).toHaveValue('Algebra');
  await expect(rows(page)).toHaveText([/Maths.*Algebra.*60 min/]);
});

test('deleting the last match focuses search and leaves other subjects available', async ({ page }) => {
  await start(page);
  await setFilters(page, { subject: 'Science' });
  await rows(page).getByRole('button', { name: /More actions/ }).click();
  await page.getByRole('button', { name: 'Delete session' }).click();
  await page.getByRole('dialog', { name: 'Delete this session?' }).getByRole('button', { name: 'Delete session' }).click();
  await expect(search(page)).toBeFocused();
  await expect(rows(page)).toHaveCount(0);
  await clearAll(page);
  await expect(rows(page)).toHaveCount(3);
});

test('applied criteria carry across a resize to the laptop fields', async ({ page }) => {
  test.skip(!isPhone(page), 'starts from the phone layout');
  await start(page);
  await setFilters(page, { subject: 'Maths', from: '2026-12-10', to: '2026-12-16' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByRole('combobox', { name: 'Subject' })).toHaveValue('Maths');
  await expect(page.getByLabel('From', { exact: true })).toHaveValue('2026-12-10');
  await expect(page.getByLabel('To', { exact: true })).toHaveValue('2026-12-16');
  await expect(rows(page)).toHaveCount(2);
});

for (const theme of ['light', 'dark']) {
  test(`axe: filter controls, the no-match and invalid states have no violations in ${theme} theme`, async ({ page }) => {
    await start(page, historyH, theme);
    const check = async () => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await check();
    if (isPhone(page)) {
      await page.getByRole('button', { name: /^Filters/ }).click();
      await sheet(page).getByLabel('From', { exact: true }).fill('2026-12-16');
      await sheet(page).getByLabel('To', { exact: true }).fill('2026-12-13');
      await expect(sheet(page).getByRole('alert')).toBeVisible();
      await check();
      await sheet(page).getByRole('button', { name: 'Cancel' }).click();
    } else {
      await page.getByLabel('From', { exact: true }).fill('2026-12-16');
      await page.getByLabel('To', { exact: true }).fill('2026-12-13');
      await expect(page.getByRole('alert')).toBeVisible();
      await check();
      await clearAll(page);
    }
    await search(page).fill('Biology');
    await expect(page.getByText(NO_MATCH)).toBeVisible();
    await check();
  });
}
