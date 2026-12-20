import { openData } from './openData';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { historyH } from '../fixtures/history';
import { expect, SEED, test, followTab } from './fixtures';

async function openTools(page: Page, sessions: typeof historyH = []) {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.addInitScript(data => {
    if (sessionStorage.seeded) return;
    localStorage.setItem('tally.data', JSON.stringify(data));
    sessionStorage.seeded = '1';
  }, { ...SEED, sessions });
  await page.goto('/#/study-tools');
  await expect(page.getByRole('heading', { name: 'Study tools' })).toBeVisible();
}

const saved = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function deleteMaths(page: Page) {
  await page.getByRole('button', { name: /^More actions for Maths\b/ }).click();
  await button(page, 'Delete session').click();
  await button(page, 'Delete session').click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

async function addExam(page: Page) {
  await page.getByRole('button', { name: 'Add exam', exact: true }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Exam name').fill('Term assessment');
  await form.getByLabel('Subject').fill('Maths');
  await form.locator('input[type=date]').fill('2026-12-20');
  await form.getByRole('button', { name: 'Save exam' }).click();
  await expect(form).toBeHidden();
  await expect(page.locator('main')).toContainText('4 days left');
}

test('NAV-07: refreshing Study tools preserves H, the goal and the exam', async ({ page }) => {
  await openTools(page, historyH);
  await addExam(page);
  const before = await saved(page);
  const data = JSON.parse(before!);
  expect(data.sessions).toEqual(historyH);
  expect(data.goalMinutes).toBe(600);
  expect(data.exams).toHaveLength(1);
  await page.reload();
  await expect(page).toHaveURL(/#\/study-tools$/);
  await expect(page.locator('main')).toContainText('Term assessment');
  await expect(page.locator('main')).toContainText('4 days left');
  expect(await saved(page)).toBe(before);
});

test('UX-14: an exam alone blocks samples until confirmed reset', async ({ page }) => {
  await openTools(page);
  await addExam(page);
  await page.goto('/#/dashboard');
  await openData(page);
  const sample = page.getByRole('button', { name: 'Load sample data' });
  await expect(sample).toBeDisabled();
  await expect(page.locator('main')).toContainText('Term assessment');
  expect(JSON.parse((await saved(page))!).sessions).toEqual([]);
  await openData(page);
  await page.getByRole('button', { name: 'Clear all data', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Clear all data', exact: true }).click();
  await openData(page);
  await expect(sample).toBeEnabled();
  await page.reload();
  await openData(page);
  await expect(sample).toBeEnabled();
  await expect(page.locator('main')).not.toContainText('Term assessment');
  expect(await saved(page)).toBeNull();
});

test('B1-14: removing the last Maths session keeps the exam and its subject', async ({ page }) => {
  await openTools(page, [historyH[0]!]);
  await addExam(page);
  const before = JSON.parse((await saved(page))!).exams;
  await page.goto('/#/history');
  await deleteMaths(page);
  await page.goto('/#/study-tools');
  await page.reload();
  await expect(page.locator('main')).toContainText('Maths');
  expect(JSON.parse((await saved(page))!)).toMatchObject({ sessions: [], exams: before });
});

for (const action of ['delete', 'move']) {
  test(`B3-06 and ${action === 'delete' ? 'B3-07' : 'B3-08'}: fill a gap then ${action} the middle session`, async ({ page }) => {
    await openTools(page, [14, 16].map((day, i) => ({
      ...historyH[i]!, subject: 'English', studyDate: `2026-12-${day}`,
    })));
    await followTab(page, 'Dashboard');
    const streak = page.getByRole('region', { name: 'Study streak' });
    await expect(streak).toContainText('Longest: 1 day');
    await button(page, 'Add session').click();
    const form = page.getByRole('dialog');
    await form.getByLabel('Subject').fill('Maths');
    await form.getByLabel('Study date').fill('2026-12-15');
    await form.getByLabel('Minutes studied').fill('45');
    await form.getByRole('radio', { name: '3', exact: true }).press('Space');
    await button(page, 'Save session').click();
    await expect(streak).toContainText('Longest: 3 days');
    await page.goto('/#/history');
    if (action === 'delete') await deleteMaths(page);
    else {
      await page.getByRole('button', { name: /^Edit Maths\b/ }).click();
      await form.getByLabel('Study date').fill('2026-12-12');
      await button(page, 'Save changes').click();
      await expect(form).toBeHidden();
    }
    await page.goto('/#/dashboard');
    await expect(streak).toContainText('Longest: 1 day');
    expect(JSON.parse((await saved(page))!).sessions).toHaveLength(action === 'delete' ? 2 : 3);
  });
}

for (const theme of ['light', 'dark']) {
  test(`axe: exam, countdown, streak and invalid form in ${theme}`, async ({ page }) => {
    await openTools(page, historyH);
    await page.evaluate(theme => {
      const data = JSON.parse(localStorage.getItem('tally.data')!);
      localStorage.setItem('tally.data', JSON.stringify({ ...data, theme }));
    }, theme);
    await page.reload();
    await addExam(page);
    const scan = async () => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await scan();
    await page.goto('/#/dashboard');
    await expect(page.getByRole('region', { name: 'Study streak' })).toBeVisible();
    await expect(page.locator('main')).toContainText('4 days left');
    await scan();
    await page.goto('/#/study-tools');
    await button(page, 'Add exam').click();
    await button(page, 'Save exam').click();
    await expect(page.getByRole('dialog')).toContainText('Exam name is required.');
    await scan();
  });
}
