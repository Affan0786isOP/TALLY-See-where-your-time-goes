import type { Page } from '@playwright/test';
import { expect, SEED, test } from './fixtures';

const exams = [
  { id: '3fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Term test', subject: 'Maths', examDate: '2026-12-20' },
  { id: '4fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Viva', subject: '', examDate: '2026-12-22' },
];

// Dashboard first, so Back from Study tools has somewhere to go.
async function openTools(page: Page, seeded = exams) {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.goto('/#/dashboard');
  await page.evaluate(data => localStorage.setItem('tally.data', JSON.stringify(data)), { ...SEED, exams: seeded });
  await page.reload();
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Study tools' }).click();
  await expect(page).toHaveURL(/#\/study-tools$/);
}

const saved = async (page: Page) => JSON.parse((await page.evaluate(() => localStorage.getItem('tally.data')))!);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const behind = (page: Page) => page.locator('header, nav[aria-label="Primary"], main');
const expectLocked = async (page: Page, locked: boolean) => {
  for (const el of await behind(page).all()) await expect(el).toHaveJSProperty('inert', locked);
};
const backdrop = (page: Page) => page.locator('.modal-backdrop').first()
  .evaluate((el) => el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));

test.describe('exam editor exits (UX-18a, 2.5)', () => {
  test('a typed add draft survives Cancel, Escape, backdrop and Back until discarded', async ({ page }) => {
    await openTools(page);
    await button(page, 'Add exam').click();
    const form = page.getByRole('dialog', { name: 'Add exam' });
    await form.getByLabel('Exam name').fill('Midterm');
    await expectLocked(page, true);

    for (const leave of [() => form.getByRole('button', { name: 'Cancel' }).click(), () => page.keyboard.press('Escape'), () => backdrop(page)]) {
      await leave();
      const ask = page.getByRole('dialog', { name: 'Discard this exam?' });
      await expect(ask).toBeVisible();
      await ask.getByRole('button', { name: 'Keep editing' }).click();
      await expect(page.getByRole('dialog', { name: 'Discard this exam?' })).toBeHidden();
      await expect(form.getByLabel('Exam name')).toHaveValue('Midterm');
    }

    await page.goBack();
    const ask = page.getByRole('dialog', { name: 'Discard this exam?' });
    await expect(ask).toBeVisible();
    await expect(page).toHaveURL(/#\/study-tools$/);
    await ask.getByRole('button', { name: 'Keep editing' }).click();
    await expect(form.getByLabel('Exam name')).toHaveValue('Midterm');

    await page.goBack();
    await page.getByRole('dialog', { name: 'Discard this exam?' }).getByRole('button', { name: 'Discard' }).click();
    await expect(page).toHaveURL(/#\/dashboard$/);
    await expect(page.getByRole('dialog')).toBeHidden();
    await expectLocked(page, false);
    expect((await saved(page)).exams).toEqual(exams);
  });

  test('discarding a typed draft returns focus to Add exam; a restored draft closes at once', async ({ page }) => {
    await openTools(page);
    await button(page, 'Add exam').click();
    await page.getByLabel('Exam name').fill('x');
    await page.getByLabel('Exam name').fill('');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(button(page, 'Add exam')).toBeFocused();

    await button(page, 'Add exam').click();
    await page.getByLabel('Exam name').fill('Midterm');
    await button(page, 'Cancel').click();
    await page.getByRole('dialog', { name: 'Discard this exam?' }).getByRole('button', { name: 'Discard' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(button(page, 'Add exam')).toBeFocused();
    expect((await saved(page)).exams).toEqual(exams);
  });

  test('an edited exam asks "Discard changes?" and a save never asks', async ({ page }) => {
    await openTools(page);
    await page.getByRole('button', { name: 'Edit Term test' }).click();
    await page.getByLabel('Subject').fill('Physics');
    await page.keyboard.press('Escape');
    const ask = page.getByRole('dialog', { name: 'Discard changes?' });
    await expect(ask).toContainText('Your changes have not been saved.');
    await ask.getByRole('button', { name: 'Discard' }).click();
    await expect(page.getByRole('button', { name: 'Edit Term test' })).toBeFocused();
    expect((await saved(page)).exams).toEqual(exams);

    await page.getByRole('button', { name: 'Edit Term test' }).click();
    await page.getByLabel('Subject').fill('Physics');
    await button(page, 'Save changes').click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(/#\/dashboard$/);
    expect((await saved(page)).exams[0].subject).toBe('Physics');
  });
});

test.describe('exam deletion lock and focus', () => {
  test('Escape after clicking a heading respects the topmost dialog', async ({ page }) => {
    await openTools(page);
    await button(page, 'Add exam').click();
    await page.getByLabel('Exam name').fill('Keep this draft');
    await page.getByRole('heading', { name: 'Add exam' }).click();
    await page.keyboard.press('Escape');
    const discard = page.getByRole('dialog', { name: 'Discard this exam?' });
    await expect(discard).toBeVisible();
    await discard.getByRole('heading').click();
    await page.keyboard.press('Escape');
    await expect(discard).toBeHidden();
    await expect(page.getByLabel('Exam name')).toHaveValue('Keep this draft');
  });

  test('Back cancels deletion without losing focus or data', async ({ page }) => {
    await openTools(page);
    await button(page, 'Delete Term test').click();
    await page.goBack();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeFocused();
    expect((await saved(page)).exams).toEqual(exams);
  });

  test('locks the page, restores focus on Keep exam and moves it to a survivor after Delete', async ({ page }) => {
    await openTools(page);
    const del = page.getByRole('button', { name: 'Delete Term test' });
    await del.click();
    await expectLocked(page, true);
    await button(page, 'Keep exam').click();
    await expectLocked(page, false);
    await expect(del).toBeFocused();

    await del.click();
    await button(page, 'Delete exam').click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expectLocked(page, false);
    await expect(page.getByRole('button', { name: 'Edit Viva' })).toBeFocused();
    expect((await saved(page)).exams).toEqual([exams[1]]);

    await page.getByRole('button', { name: 'Delete Viva' }).click();
    await button(page, 'Delete exam').click();
    await expect(button(page, 'Add exam')).toBeFocused();
  });
});

test.describe('new exam ids need a secure context', () => {
  test('fails honestly, keeps the draft and writes nothing when randomUUID is unavailable', async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined, configurable: true }); });
    await openTools(page, []);
    await button(page, 'Add exam').click();
    await page.getByLabel('Exam name').fill('Midterm');
    await page.locator('input[type=date]').fill('2026-12-20');
    await button(page, 'Save exam').click();
    await expect(page.getByRole('alert')).toContainText('could not be saved');
    await expect(page.getByLabel('Exam name')).toHaveValue('Midterm');
    expect((await saved(page)).exams).toEqual([]);
  });
});
