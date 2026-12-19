import { expect, test, type Page } from '@playwright/test';

const TODAY = '2026-12-16';
const NOW = new Date(TODAY + 'T12:00:00+05:30');
const SESSION = {
  id: 'd695b391-3bf0-4f07-a7e9-d4f587f00357', createdAt: 1,
  studyDate: TODAY, subject: 'Synthetic session', minutes: 20, confidence: 3,
};
const EXAM = {
  id: '3fa1f704-99e8-48cc-87c5-53916e84be8a',
  name: 'Fictional exam', subject: 'Maths', examDate: '2026-12-20',
};
type Evidence = { primary: string | null; backup: string | null; writes: string[] };
declare global { interface Window { inspectExamStorage: () => Evidence; } }

async function start(page: Page, primary: string | null, denyPrimary = false) {
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(({ primary, denyPrimary }) => {
    const key = 'tally.data';
    const backup = 'tally.recovery';
    const originalGet = Storage.prototype.getItem;
    const originalSet = Storage.prototype.setItem;
    const originalRemove = Storage.prototype.removeItem;
    const writes: string[] = [];
    if (primary !== null) localStorage.setItem(key, primary);
    Storage.prototype.getItem = function (name) {
      if (denyPrimary && this === localStorage && name === key) throw new DOMException('Synthetic read denial', 'SecurityError');
      return originalGet.call(this, name);
    };
    Storage.prototype.setItem = function (name, value) {
      if (this === localStorage && (name === key || name === backup)) writes.push('set:' + name);
      return originalSet.call(this, name, value);
    };
    Storage.prototype.removeItem = function (name) {
      if (this === localStorage && (name === key || name === backup)) writes.push('remove:' + name);
      return originalRemove.call(this, name);
    };
    window.inspectExamStorage = () => ({
      primary: originalGet.call(localStorage, key), backup: originalGet.call(localStorage, backup), writes,
    });
  }, { primary, denyPrimary });
  await page.goto('/#/study-tools');
  const region = page.getByRole('region', { name: 'Exams' });
  await expect(region).toBeVisible();
  return region;
}

function inspect(page: Page) {
  return page.evaluate(() => window.inspectExamStorage());
}

test('primary access denied is not an empty exam collection and offers no Add', async ({ page }) => {
  const raw = JSON.stringify({ schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'system', exams: [EXAM] });
  const exams = await start(page, raw, true);
  await expect(exams.getByText(/cannot read saved exams/i)).toBeVisible();
  await expect(exams.getByText(/No exams yet|Fictional exam/)).toHaveCount(0);
  await expect(exams.getByRole('button', { name: 'Add exam' })).toHaveCount(0);
  expect(await inspect(page)).toEqual({ primary: raw, backup: null, writes: [] });
});

test('unsupported outer schema offers no exam actions and preserves exact input bytes', async ({ page }) => {
  const raw = JSON.stringify({ schemaVersion: 999, sessions: [], goalMinutes: 600, theme: 'system', exams: [EXAM] });
  const exams = await start(page, raw);
  await expect(exams.getByText(/cannot read saved exams/i)).toBeVisible();
  await expect(exams.getByText(/No exams yet|Fictional exam/)).toHaveCount(0);
  await expect(exams.getByRole('button', { name: /Add exam|Edit|Delete/ })).toHaveCount(0);
  expect(await inspect(page)).toEqual({ primary: raw, backup: null, writes: [] });
});

test('truly empty storage offers Add without claiming any unavailable exams', async ({ page }) => {
  const exams = await start(page, null);
  await expect(exams.getByText(/No exams yet/)).toBeVisible();
  await expect(exams.getByRole('button', { name: 'Add exam' })).toBeEnabled();
  await expect(exams.getByText(/cannot read saved exams/i)).toHaveCount(0);
  expect(await inspect(page)).toEqual({ primary: null, backup: null, writes: [] });
});

test('partial session recovery keeps known valid exams and the same backup behavior', async ({ page }) => {
  const raw = JSON.stringify({
    schemaVersion: 1, sessions: [SESSION, { unusable: true }], goalMinutes: 600, theme: 'system', exams: [EXAM],
  });
  const exams = await start(page, raw);
  await expect(exams.getByText('Fictional exam', { exact: true })).toBeVisible();
  await expect(exams.getByRole('button', { name: 'Add exam' })).toBeEnabled();
  await expect(exams.getByText(/No exams yet|cannot read saved exams/i)).toHaveCount(0);
  const recovered = await inspect(page);
  expect(recovered.backup).toBe(raw);
  expect(recovered.writes).toEqual(['set:tally.recovery', 'set:tally.data']);
  expect(JSON.parse(recovered.primary!)).toMatchObject({ schemaVersion: 1, sessions: [SESSION], exams: [EXAM] });
});
