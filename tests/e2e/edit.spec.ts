import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, SEED, test } from './fixtures';
import { sampleS } from '../fixtures/history';

const NOW = new Date('2026-12-16T12:00:00+05:30');

type Stored = { id: string; subject: string; minutes: number; createdAt: number; studyDate: string; topic?: string; confidence: number };

async function start(page: Page, sessions: unknown[], theme = 'light') {
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(([seed, key]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
  }, [{ ...SEED, sessions, theme }, 'tally.data'] as const);
  await page.goto('/#/history');
}
const stored = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('tally.data') ?? '{}').sessions as Stored[]);
const edit = (page: Page, subject: string) => page.getByRole('button', { name: new RegExp(`^Edit ${subject}\\b`) });
const more = (page: Page, subject: string) => page.getByRole('button', { name: new RegExp(`^More actions for ${subject}\\b`) });
const form = (page: Page) => page.getByRole('dialog', { name: 'Edit session' });
const confirm = (page: Page) => page.getByRole('dialog', { name: 'Delete this session?' });
const maths = { ...sampleS[0]!, minutes: 45 };
const science = { ...sampleS[2]!, studyDate: '2026-12-16', createdAt: 1, minutes: 30 };

async function deleteVia(page: Page, subject: string) {
  await more(page, subject).click();
  await page.getByRole('button', { name: 'Delete session' }).click();
  await expect(confirm(page)).toBeVisible();
}

test('F3-01 / F3-11: editing a duration saves one record and survives a reload', async ({ page }) => {
  await start(page, [maths]);
  await edit(page, 'Maths').click();
  await expect(form(page).getByLabel('Minutes studied')).toHaveValue('45');
  await form(page).getByLabel('Minutes studied').fill('60');
  await form(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(form(page)).toBeHidden();
  await expect(page.getByRole('status')).toContainText('Session updated · Maths · 1 h');
  await expect(edit(page, 'Maths')).toBeFocused();
  expect((await stored(page)).map((s) => s.minutes)).toEqual([60]);
  await page.reload();
  expect((await stored(page)).map((s) => s.minutes)).toEqual([60]);
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('main').getByRole('listitem')).toContainText('60 min');
});

test('F2-06: an edited session keeps its id and creation time and stays in place', async ({ page }) => {
  const early = { ...maths, id: 'e1000000-0000-4000-8000-000000000001', createdAt: new Date('2026-12-16T09:00:00+05:30').getTime() };
  const late = { ...maths, id: 'e1000000-0000-4000-8000-000000000002', subject: 'English', createdAt: new Date('2026-12-16T11:00:00+05:30').getTime() };
  await start(page, [early, late]);
  await edit(page, 'Maths').click();
  await form(page).getByLabel('Minutes studied').fill('50');
  await form(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(form(page)).toBeHidden();
  const saved = (await stored(page)).find((s) => s.id === early.id)!;
  expect(saved.createdAt).toBe(early.createdAt);
  expect(saved.minutes).toBe(50);
  await expect(page.getByRole('main').getByRole('listitem').first()).toContainText('English');
});

test('F3-03: moving a session out of the week keeps it in history', async ({ page }) => {
  await start(page, [maths]);
  await edit(page, 'Maths').click();
  await form(page).getByLabel('Study date').fill('2026-12-09');
  await expect(form(page).getByText(/After saving/)).toBeHidden();
  await form(page).getByRole('button', { name: 'Save changes' }).click();
  expect((await stored(page)).map((s) => s.studyDate)).toEqual(['2026-12-09']);
  await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(['9 Dec 2026']);
});

test('F3-04: a full day rejects one extra minute; the original is untouched', async ({ page }) => {
  const a = { ...maths, id: 'e2000000-0000-4000-8000-000000000001', minutes: 1000 };
  const b = { ...science, id: 'e2000000-0000-4000-8000-000000000002', minutes: 440 };
  await start(page, [a, b]);
  await edit(page, 'Science').click();
  await form(page).getByLabel('Minutes studied').fill('441');
  await form(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(form(page).getByText(/cannot exceed 1,440 minutes/)).toBeVisible();
  await expect(form(page).getByLabel('Minutes studied')).toBeFocused();
  expect((await stored(page)).map((s) => s.minutes)).toEqual([1000, 440]);
  await form(page).getByLabel('Minutes studied').fill('440');
  await form(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(form(page)).toBeHidden();
});

test('F3-16: a negative duration is rejected and the original is preserved', async ({ page }) => {
  await start(page, [maths]);
  await edit(page, 'Maths').click();
  await form(page).getByLabel('Minutes studied').fill('-30');
  await form(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(form(page).getByText('Enter a whole number from 1 to 1,440 minutes.')).toBeVisible();
  expect((await stored(page))[0]!.minutes).toBe(45);
});

test('SEC-05: markup typed into an edited subject renders as text', async ({ page }) => {
  await start(page, [maths]);
  await edit(page, 'Maths').click();
  await form(page).getByLabel('Subject').fill('<b>Maths</b>');
  await form(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('main').locator('.history-subject').getByText('<b>Maths</b>')).toBeVisible();
  await expect(page.locator('main b')).toHaveCount(0);
});

test('ST-06: failed edit and failed delete both keep the original record', async ({ page }) => {
  await start(page, [maths]);
  await edit(page, 'Maths').click();
  await form(page).getByLabel('Minutes studied').fill('60');
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await form(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(form(page).getByRole('alert')).toContainText('could not be saved');
  await expect(form(page).getByLabel('Minutes studied')).toHaveValue('60');
  await form(page).getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Discard' }).click();
  await deleteVia(page, 'Maths');
  await confirm(page).getByRole('button', { name: 'Delete session' }).click();
  await expect(confirm(page).getByRole('alert')).toContainText('could not be deleted');
  expect((await stored(page)).map((s) => s.minutes)).toEqual([45]);
  await confirm(page).getByRole('button', { name: 'Keep session' }).click();
  await expect(page.getByRole('main').getByRole('listitem')).toContainText('45 min');
});

test('UX-18: unchanged edit closes silently; a changed one asks before discarding', async ({ page }) => {
  await start(page, [maths]);
  await edit(page, 'Maths').click();
  await form(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(form(page)).toBeHidden();
  await edit(page, 'Maths').click();
  await form(page).getByLabel('Minutes studied').fill('90');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await form(page).getByLabel('Minutes studied').fill('45');
  await form(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(form(page)).toBeHidden();
  expect((await stored(page))[0]!.minutes).toBe(45);
});

test('F3-08 / F3-09: cancel keeps the record; deleting removes only the chosen one', async ({ page }) => {
  await start(page, [maths, science]);
  await deleteVia(page, 'Maths');
  await expect(confirm(page).getByRole('button', { name: 'Keep session' })).toBeFocused();
  await expect(confirm(page)).toContainText('1 h 15 min before, 30 min after');
  await page.keyboard.press('Escape');
  await expect(confirm(page)).toBeHidden();
  await expect(more(page, 'Maths')).toBeFocused();
  expect(await stored(page)).toHaveLength(2);
  await deleteVia(page, 'Maths');
  await confirm(page).getByRole('button', { name: 'Delete session' }).click();
  await expect(page.getByRole('status')).toContainText('Session deleted · Maths · 45 min');
  await expect(edit(page, 'Science')).toBeFocused();
  expect((await stored(page)).map((s) => s.subject)).toEqual(['Science']);
});

test('F3-10 / F3-12: deleting the last record empties History and stays deleted after refresh', async ({ page }, testInfo) => {
  await start(page, [science]);
  await deleteVia(page, 'Science');
  await confirm(page).getByRole('button', { name: 'Delete session' }).click();
  await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(['No sessions yet']);
  const art = page.locator('svg.journal-art use');
  await expect(art).toHaveAttribute('href', '#tally-journal-art');
  expect(await art.evaluate(node => (node as SVGGraphicsElement).getBBox().width)).toBeGreaterThan(0);
  await testInfo.attach('Empty History artwork (fictional data)', { body: await page.screenshot(), contentType: 'image/png' });
  await page.reload();
  expect(await stored(page)).toEqual([]);
  await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
});

test('deleting the last record in an already-open offline History keeps the empty-state art available', async ({ page }) => {
  await start(page, [science]);
  await expect(more(page, 'Science')).toBeVisible();
  const requests: string[] = [];
  page.on('request', request => {
    if (/^https?:/i.test(request.url())) requests.push(request.url());
  });
  await page.context().setOffline(true);
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
  await deleteVia(page, 'Science');
  await confirm(page).getByRole('button', { name: 'Delete session' }).click();
  await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
  const art = page.locator('svg.journal-art use');
  await expect(art).toHaveAttribute('href', '#tally-journal-art');
  expect(await art.evaluate(node => (node as SVGGraphicsElement).getBBox().width)).toBeGreaterThan(0);
  expect(await stored(page)).toEqual([]);
  expect(requests).toEqual([]);
  await page.context().setOffline(false);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
  expect(await stored(page)).toEqual([]);
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 720 } });
  test('Edit is a visible control and More actions is a labelled menu dialog', async ({ page }, testInfo) => {
    await start(page, [maths]);
    await expect(edit(page, 'Maths')).toBeVisible();
    await more(page, 'Maths').click();
    const menu = page.getByRole('dialog', { name: /Maths · Algebra · 16 Dec 2026 · 45 min/ });
    await expect(menu.getByRole('button')).toHaveText(['Edit session', 'Delete session', 'Cancel']);
    await menu.getByRole('button', { name: 'Edit session' }).click();
    await expect(form(page)).toBeVisible();
    await testInfo.attach('History Edit desktop (fictional data)', { body: await page.screenshot(), contentType: 'image/png' });
  });
});

test.describe('phone', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('tapping a row opens Edit directly', async ({ page }) => {
    await start(page, [maths]);
    await page.getByRole('main').getByRole('listitem').click({ position: { x: 20, y: 20 } });
    await expect(form(page)).toBeVisible();
  });

  test('MOB-F3: edit to 90, cancel, then confirm deletion — every control reachable at 320px', async ({ page }) => {
    const a = { ...maths, id: 'e3000000-0000-4000-8000-000000000001', minutes: 30 };
    const b = { ...maths, id: 'e3000000-0000-4000-8000-000000000002', subject: 'English', minutes: 150, createdAt: 2 };
    await start(page, [a, b]);
    await page.getByRole('main').getByRole('listitem').filter({ hasText: 'Maths' }).click({ position: { x: 20, y: 20 } });
    await form(page).getByLabel('Minutes studied').fill('90');
    await form(page).getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(form(page)).toBeHidden();
    await more(page, 'Maths').click();
    for (const name of ['Edit session', 'Delete session', 'Cancel']) {
      const box = await page.getByRole('button', { name, exact: true }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(43.5);
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    }
    await page.getByRole('button', { name: 'Delete session' }).click();
    for (const name of ['Keep session', 'Delete session']) {
      const box = await confirm(page).getByRole('button', { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(43.5);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    }
    await confirm(page).getByRole('button', { name: 'Delete session' }).click();
    expect((await stored(page)).map((s) => s.minutes)).toEqual([150]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe('phone touch', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('the stretched Edit target survives a touch and More stays independent', async ({ page }, testInfo) => {
    await start(page, [maths]);
    await page.getByRole('main').getByRole('listitem').tap({ position: { x: 20, y: 20 } });
    await expect(form(page)).toBeVisible();
    await testInfo.attach('History Edit phone (fictional data)', { body: await page.screenshot(), contentType: 'image/png' });
    await form(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(form(page)).toBeHidden();
    await more(page, 'Maths').tap();
    await expect(page.getByRole('button', { name: 'Delete session', exact: true })).toBeVisible();
    await expect(form(page)).toBeHidden();
  });
});

for (const theme of ['light', 'dark']) {
  test(`axe: edit, actions and delete dialogs have no violations (${theme})`, async ({ page }) => {
    await start(page, [maths], theme);
    const scan = async () => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await edit(page, 'Maths').click();
    await expect(form(page)).toBeVisible();
    await scan();
    await form(page).getByRole('button', { name: 'Cancel' }).click();
    await more(page, 'Maths').click();
    await expect(page.getByRole('button', { name: 'Delete session' })).toBeVisible();
    await scan();
    await page.getByRole('button', { name: 'Delete session' }).click();
    await expect(confirm(page)).toBeVisible();
    await scan();
  });
}
