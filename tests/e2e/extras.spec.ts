import type { Page } from '@playwright/test';
import { expect, SEED, test, followTab, primaryNavigation } from './fixtures';

const id = (n: number) => `${String(n).padStart(2, '0')}a1f704-99e8-48cc-87c5-53916e84be8a`;
const session = (n: number, studyDate: string) => ({
  id: id(n), createdAt: 1797465600000 + n, studyDate, subject: 'Maths', minutes: 30, confidence: 3,
});
const exam = (n: number, name: string, examDate: string) => ({ id: id(n), name, subject: 'Maths', examDate });

async function open(page: Page, route: string, data: object = {}, iso = '2026-12-16T12:00:00+05:30') {
  await page.clock.setFixedTime(new Date(iso));
  await page.addInitScript(seed => {
    if (sessionStorage.seeded) return;
    localStorage.setItem('tally.data', JSON.stringify(seed));
    sessionStorage.seeded = '1';
  }, { ...SEED, ...data });
  await page.goto(`/#/${route}`);
}

const streak = (page: Page) => page.getByRole('region', { name: 'Study streak' });

test.describe('B3 streak', () => {
  test('B3-01: 14, 15, 16 Dec shows 3 days and marks the studied days', async ({ page }) => {
    await open(page, 'dashboard', { sessions: [14, 15, 16].map(d => session(d, `2026-12-${d}`)) });
    await expect(streak(page)).toContainText('3 days');
    await expect(streak(page)).toContainText('Longest: 3 days');
    await expect(streak(page).getByRole('listitem')).toHaveCount(7);
    await expect(streak(page).getByRole('listitem').last()).toContainText('Studied');
    await expect((await primaryNavigation(page)).getByRole('link', { name: 'Study tools' })).toBeVisible();
  });

  test('B3-04: a gap yesterday leaves 1 day current and 3 longest', async ({ page }) => {
    await open(page, 'dashboard', { sessions: [12, 13, 14, 16].map(d => session(d, `2026-12-${d}`)) });
    await expect(streak(page)).toContainText('1 day');
    await expect(streak(page)).toContainText('Longest: 3 days');
  });

  test('B3-10: no sessions shows no streak', async ({ page }) => {
    await open(page, 'dashboard');
    await expect(streak(page)).toHaveCount(0);
  });

  test('a run ending yesterday drops to 0 when a whole day is missed, at midnight', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-16T12:00:00+05:30') });
    await page.goto('/#/dashboard');
    await page.evaluate(seed => localStorage.setItem('tally.data', JSON.stringify(seed)),
      { ...SEED, sessions: [13, 14, 15].map(d => session(d, `2026-12-${d}`)) });
    await page.reload();
    await expect(streak(page)).toContainText('3 days');
    await page.clock.fastForward('24:00:00');
    await expect(streak(page)).toContainText('0 days');
  });
});

test.describe('B1 exams', () => {
  test('B1-01..04: countdown labels, edit and persistence', async ({ page }) => {
    await open(page, 'study-tools', { exams: [exam(1, 'Maths exam', '2026-12-20'), exam(2, 'Today exam', '2026-12-16'), exam(3, 'Old exam', '2026-12-15')] });
    const list = page.locator('.exam-list');
    await expect(list).toContainText('4 days left');
    await expect(list).toContainText('Today');
    await expect(list).toContainText('Past');
    await page.getByRole('button', { name: 'Edit Maths exam' }).click();
    await page.getByRole('dialog').locator('input[type=date]').fill('2026-12-22');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(list).toContainText('6 days left');
    await page.reload();
    await expect(list).toContainText('6 days left');
  });

  test('B1-05: deleting one exam leaves the other', async ({ page }) => {
    await open(page, 'study-tools', { exams: [exam(1, 'Maths exam', '2026-12-20'), exam(2, 'Science exam', '2026-12-21')] });
    await page.getByRole('button', { name: 'Delete Maths exam' }).click();
    await page.getByRole('button', { name: 'Delete exam' }).click();
    await expect(page.locator('main')).not.toContainText('Maths exam');
    await expect(page.locator('main')).toContainText('Science exam');
  });

  test('B1-08..11: validation messages and today is accepted', async ({ page }) => {
    await open(page, 'study-tools');
    await page.getByRole('button', { name: 'Add exam' }).click();
    const form = page.getByRole('dialog');
    await form.getByLabel('Exam name').fill('   ');
    await form.locator('input[type=date]').fill('2026-12-20');
    await form.getByRole('button', { name: 'Save exam' }).click();
    await expect(form).toContainText('Exam name is required.');
    await form.getByLabel('Exam name').fill('Mock');
    await form.locator('input[type=date]').fill('2026-12-15');
    await form.getByRole('button', { name: 'Save exam' }).click();
    await expect(form).toContainText('Exam date must be today or later.');
    await form.locator('input[type=date]').fill('2026-12-16');
    await form.getByRole('button', { name: 'Save exam' }).click();
    await expect(form).toBeHidden();
    await expect(page.locator('.exam-list')).toContainText('Today');
  });

  test('B1-07: the countdown moves at midnight', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-16T12:00:00+05:30') });
    await page.goto('/#/dashboard');
    await page.evaluate(seed => localStorage.setItem('tally.data', JSON.stringify(seed)),
      { ...SEED, exams: [exam(1, 'Maths exam', '2026-12-20')] });
    await page.goto('/#/study-tools');
    await page.reload();
    await expect(page.locator('main')).toContainText('4 days left');
    await page.clock.fastForward('24:00:00');
    await expect(page.locator('main')).toContainText('3 days left');
  });

  test('B1-16: a past exam is kept as Past and the Dashboard omits the countdown', async ({ page }) => {
    await open(page, 'dashboard', { exams: [exam(1, 'Old exam', '2026-12-15')] });
    await expect(page.getByRole('region', { name: 'Next exam' })).toHaveCount(0);
    await followTab(page, 'Study tools');
    await expect(page.locator('main')).toContainText('Old exam');
    await expect(page.locator('main')).toContainText('Past');
  });

  test('NAV-05: the Dashboard links to Study tools and the nav lists it', async ({ page }) => {
    await open(page, 'dashboard', { exams: [exam(1, 'Maths exam', '2026-12-20')] });
    await expect(page.getByRole('region', { name: 'Next exam' })).toContainText('4 days left');
    await page.getByRole('link', { name: 'Manage exams' }).click();
    await expect(page).toHaveURL(/#\/study-tools$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Study tools' })).toBeVisible();
  });

  test('no horizontal overflow on Study tools and the Dashboard', async ({ page }) => {
    const data = { sessions: [14, 15, 16].map(d => session(d, `2026-12-${d}`)), exams: [exam(1, 'A very long exam name that keeps going and going for wrapping checks', '2026-12-20')] };
    for (const route of ['study-tools', 'dashboard']) {
      await open(page, route, data);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      expect(overflow, route).toBe(false);
    }
  });
});
