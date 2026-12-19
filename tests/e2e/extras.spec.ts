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
  for (const mode of ['Add', 'Edit'] as const) {
    for (const enlarged of [false, true]) {
      test(`Exam header fits: ${mode}, ${enlarged ? '200%' : 'default'} text`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, 'study-tools', { exams: [exam(1, 'Maths exam', '2026-12-20')] });
        if (enlarged) {
          // Fixed-size controls need explicit 2× equivalents in this text-only simulation.
          await page.addStyleTag({ content: `
            html { font-size: 200%; }
            :root {
              --text-label-size: .875rem; --text-label-lh: 1.25rem;
              --text-control-size: 1rem; --text-control-lh: 1.5rem;
            }
            body, .primary-button, .text-button, .icon-button { font-size: 1rem; line-height: 1.5; }
          ` });
        }

        const opener = page.getByRole('button', { name: `${mode} ${mode === 'Edit' ? 'Maths ' : ''}exam`, exact: true });
        await opener.press('Enter');
        const dialog = page.getByRole('dialog', { name: `${mode} exam`, exact: true });
        const heading = dialog.getByRole('heading', { name: `${mode} exam`, exact: true });
        const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
        const save = dialog.getByRole('button', { name: mode === 'Edit' ? 'Save changes' : 'Save exam', exact: true });
        await expect(dialog.getByLabel('Exam name')).toBeFocused();
        if (enlarged) {
          await expect(heading).toHaveCSS('font-size', '48px');
          await expect(cancel).toHaveCSS('font-size', '32px');
        }
        await page.keyboard.press('Shift+Tab');
        await expect(cancel).toBeFocused();
        const geometry = await cancel.evaluate((button) => {
          const header = button.closest('.sheet-head')!;
          const sheet = button.closest('.sheet')!;
          const box = button.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(button);
          const rects = [...range.getClientRects()];
          const title = header.querySelector('h2')!.getBoundingClientRect();
          return {
            labelOverhang: Math.max(0, ...rects.map(r => Math.max(box.left - r.left, r.right - box.right))),
            headerOverflow: header.scrollWidth - header.clientWidth,
            sheetOverflow: sheet.scrollWidth - sheet.clientWidth,
            rowOffset: Math.abs(box.top + box.height / 2 - title.top - title.height / 2),
          };
        });
        expect(geometry.labelOverhang).toBeLessThanOrEqual(1);
        expect(geometry.headerOverflow).toBe(0);
        expect(geometry.sheetOverflow).toBe(0);
        if (!enlarged) expect(geometry.rowOffset).toBeLessThan(1);

        await page.keyboard.press('Shift+Tab');
        await expect(save).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(opener).toBeFocused();
      });
    }
  }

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

  test('a keyboard validation focus already has its error and a corrected exam saves once', async ({ page }) => {
    await open(page, 'study-tools');
    const readPrimary = () => page.evaluate(() => localStorage.getItem('tally.data'));
    const before = await readPrimary();
    await page.evaluate(() => {
      const root = document.documentElement;
      root.dataset.examSaveAttempts = '0';
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === localStorage && key === 'tally.data') {
          root.dataset.examSaveAttempts = String(Number(root.dataset.examSaveAttempts) + 1);
        }
        return original.call(this, key, value);
      };
    });
    const saveAttempts = page.locator('html');
    const opener = page.getByRole('button', { name: 'Add exam', exact: true });
    await opener.press('Enter');
    const form = page.getByRole('dialog', { name: 'Add exam' });
    const date = form.getByLabel('Exam date', { exact: true });
    const save = form.getByRole('button', { name: 'Save exam', exact: true });
    await form.getByLabel('Exam name').fill('Fictional term test');
    await date.evaluate(field => {
      field.addEventListener('focus', () => {
        const id = field.getAttribute('aria-describedby');
        field.dataset.invalidAtFocus = field.getAttribute('aria-invalid') ?? '';
        field.dataset.descriptionAtFocus = id ? document.getElementById(id)?.textContent ?? '' : '';
      }, { once: true });
    });

    await save.press('Enter');
    await expect(date).toBeFocused();
    await expect(date).toHaveAttribute('data-invalid-at-focus', 'true');
    await expect(date).toHaveAttribute('data-description-at-focus', 'Exam date is required.');
    await expect(date).toHaveAccessibleDescription(/Exam date is required\.$/);
    await expect(form.getByLabel('Exam name')).toHaveValue('Fictional term test');
    await expect(saveAttempts).toHaveAttribute('data-exam-save-attempts', '0');
    expect(await readPrimary()).toBe(before);

    await date.fill('2026-12-17');
    await save.press('Enter');
    await expect(form).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(saveAttempts).toHaveAttribute('data-exam-save-attempts', '1');
    const stored = await readPrimary();
    expect(JSON.parse(stored!).exams).toEqual([
      { id: expect.any(String), name: 'Fictional term test', subject: '', examDate: '2026-12-17' },
    ]);
    await page.reload();
    await expect(page.locator('.exam-list').getByRole('listitem')).toHaveCount(1);
    await expect(page.locator('.exam-list')).toContainText('Fictional term test');
    expect(await readPrimary()).toBe(stored);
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

  test('keyboard Manage exams moves focus to the destination without saving', async ({ page }) => {
    await open(page, 'dashboard', { exams: [exam(1, 'Maths exam', '2026-12-20')] });
    const saved = await page.evaluate(() => localStorage.getItem('tally.data'));
    await page.getByRole('link', { name: 'Manage exams' }).press('Enter');
    const heading = page.getByRole('heading', { level: 1, name: 'Study tools' });
    await expect(heading).toBeFocused({ timeout: 1000 });
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Add exam' })).toBeFocused();
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(saved);
  });

  test('primary navigation keeps its keyboard focus when opening Study tools', async ({ page }) => {
    await open(page, 'dashboard');
    await page.getByRole('banner').waitFor();
    const menu = page.getByRole('button', { name: 'Open navigation' });
    const mobile = await menu.isVisible();
    if (mobile) await menu.press('Enter');
    const tools = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Study tools' });
    await tools.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Study tools' })).toBeVisible();
    await expect(mobile ? menu : tools).toBeFocused();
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
