import type { Locator, Page } from '@playwright/test';
import { describeHorizontalOverflow, expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

// Study tools hosts Preferences as a native <details> panel.
async function openPreferences(page: Page) {
  await followTab(page, 'Study tools');
  const panel = page.locator('details').filter({ has: page.locator('summary', { hasText: 'Preferences' }) });
  if (!(await panel.evaluate(node => (node as HTMLDetailsElement).open))) {
    await panel.locator('summary').first().click();
  }
  await expect(panel).toHaveJSProperty('open', true);
  return panel;
}

async function expectChoices(panel: Locator, choices: { theme: string; layout: string; date: string;
  time: string; duration: string; week: string }) {
  await expect(panel.getByRole('radio', { name: choices.theme, exact: true })).toBeChecked();
  await expect(panel.getByRole('radio', { name: choices.layout, exact: true })).toBeChecked();
  await expect(panel.getByLabel('Date', { exact: true })).toHaveValue(choices.date);
  await expect(panel.getByLabel('Time', { exact: true })).toHaveValue(choices.time);
  await expect(panel.getByLabel('Study time', { exact: true })).toHaveValue(choices.duration);
  await expect(panel.getByLabel(/^Report week/)).toHaveValue(choices.week);
}

// Same sample rows, shown with the chosen date and study-time formats.
async function expectHistory(page: Page, today: string, row: string) {
  await followTab(page, 'History');
  await expect(page.getByRole('heading', { name: `Today · ${today}`, exact: true })).toBeVisible();
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(3);
  for (const topic of ['Algebra', 'Grammar', 'Motion']) {
    await expect(rows.filter({ has: page.getByText(topic, { exact: true }) })).toContainText(row);
  }
}

const studyRecords = (page: Page) => page.evaluate(() => new Promise<{
  sessions: unknown[]; exams: unknown[]; goalMinutes: number; original: string | null;
  focus: { run: unknown }; settings: unknown;
}>((resolve, reject) => {
  const open = indexedDB.open('tally.profile.v2');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const read = db.transaction('candidate').objectStore('candidate').get('current');
    read.onerror = () => reject(read.error);
    read.onsuccess = () => {
      const { data: { sessions, exams, goalMinutes }, focus, settings } = read.result;
      resolve({ sessions, exams, goalMinutes, focus, settings, original: localStorage.getItem('tally.data') });
    };
    db.close();
  };
}));

test('theme, density and formats survive reload and reach History; Reset appearance keeps records and formats', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-19T12:00:00+05:30'));
  await selectSample(page);
  await followTab(page, 'Study tools');
  await page.getByRole('button', { name: 'Add exam', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Exam name').fill('Geometry exam');
  await dialog.getByLabel('Subject').fill('Maths');
  await dialog.locator('input[type=date]').fill('2027-01-22');
  await dialog.getByRole('button', { name: 'Save exam' }).click();
  await expect(dialog).toBeHidden();
  await followTab(page, 'Focus');
  await page.getByText('Pomodoro', { exact: true }).click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeEnabled();
  const records = await studyRecords(page);
  expect(records.sessions).toHaveLength(3);
  expect(records.exams).toHaveLength(1);
  expect(records.focus.run).toBeTruthy();
  const html = page.locator('html');

  let preferences = await openPreferences(page);
  await preferences.getByRole('radio', { name: 'Dark', exact: true }).check();
  await preferences.getByRole('radio', { name: 'Compact', exact: true }).check();
  await preferences.getByLabel('Subject is due after').selectOption('14');
  await preferences.getByLabel('Date', { exact: true }).selectOption('iso');
  await preferences.getByLabel('Time', { exact: true }).selectOption('24h');
  await preferences.getByLabel('Study time', { exact: true }).selectOption('clock');
  await preferences.getByLabel(/^Report week/).selectOption('monday');
  await preferences.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(preferences.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-layout', 'compact');

  const chosen = { theme: 'Dark', layout: 'Compact', date: 'iso', time: '24h', duration: 'clock', week: 'monday' };
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-layout', 'compact');
  preferences = await openPreferences(page);
  await expectChoices(preferences, chosen);
  await expect(preferences.getByLabel('Subject is due after')).toHaveValue('14');
  await expectHistory(page, '2026-12-19', '1:00');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-layout', 'compact');

  preferences = await openPreferences(page);
  await preferences.getByRole('button', { name: 'Reset appearance', exact: true }).click();
  await expect(preferences.getByRole('status').filter({
    hasText: 'Appearance reset to System theme and Standard layout.',
  })).toBeVisible();
  // System resolves to the browser's default light scheme.
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(html).toHaveAttribute('data-layout', 'standard');
  await expectChoices(preferences, { ...chosen, theme: 'System', layout: 'Standard' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).toHaveAttribute('data-theme', 'light');

  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(html).toHaveAttribute('data-layout', 'standard');
  preferences = await openPreferences(page);
  await expectChoices(preferences, { ...chosen, theme: 'System', layout: 'Standard' });
  await expect(preferences.getByLabel('Subject is due after')).toHaveValue('14');
  await expectHistory(page, '2026-12-19', '1:00');
  expect(await studyRecords(page)).toEqual(records);
});

test('System sets the initial scheme before app startup and follows OS changes until Light is saved', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    // The parser has run the inline theme script, but deferred modules have not started.
    document.addEventListener('readystatechange', () => {
      if (document.readyState !== 'interactive') return;
      const root = document.documentElement;
      root.dataset.initialScheme = `${root.dataset.theme}/${root.style.colorScheme}`;
    });
  });
  await selectSample(page);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-initial-scheme', 'dark/dark');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveAttribute('data-theme', 'dark');
  const panel = await openPreferences(page);
  await panel.getByRole('radio', { name: 'Light', exact: true }).check();
  await panel.getByRole('button', { name: 'Save preferences' }).click();
  await expect(panel.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.reload();
  const reopened = await openPreferences(page);
  await expect(reopened.getByRole('radio', { name: 'Light', exact: true })).toBeChecked();
  await expect(html).toHaveAttribute('data-theme', 'light');
});

async function dashboardMetrics(page: Page) {
  await expect(page.locator('.dashboard #subjects-title')).toBeVisible();
  return page.locator('.dashboard').evaluate(async dashboard => {
    await document.fonts.ready;
    const subjects = dashboard.querySelector('[aria-labelledby="subjects-title"]')!;
    const buttons = Array.from(dashboard.querySelectorAll('button')).filter(button => button.offsetHeight);
    return {
      margin: parseFloat(getComputedStyle(subjects).marginBlockStart),
      fonts: Array.from(dashboard.querySelectorAll('h2, p, button'))
        .filter(node => node.getClientRects().length)
        .map(node => getComputedStyle(node).fontSize),
      targets: buttons.map(button => [button.offsetWidth, button.offsetHeight]),
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
}

for (const enlarged of [false, true]) {
  test(`Compact reduces Dashboard spacing without shrinking text or controls (${enlarged ? '320px, 200% text, forced colors, reduced motion' : 'desktop'})`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: enlarged ? 320 : 1280, height: 800 });
    if (enlarged) await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await selectSample(page);
    if (enlarged) {
      // Include fixed-size typography in the same simulation as profile-zoom.spec.ts.
      await page.evaluate(() => {
        function scale(rules: CSSRuleList) {
          for (const rule of Array.from(rules)) {
            if (rule instanceof CSSGroupingRule) scale(rule.cssRules);
            if (!(rule instanceof CSSStyleRule)) continue;
            for (const property of ['font-size', 'line-height']) {
              const value = rule.style.getPropertyValue(property);
              if (/^[\d.]+px$/.test(value)) rule.style.setProperty(property, 2 * parseFloat(value) + 'px');
            }
          }
        }
        for (const sheet of Array.from(document.styleSheets)) scale(sheet.cssRules);
        document.documentElement.style.fontSize = '200%';
      });
    }
    const standard = await dashboardMetrics(page);
    expect(standard.overflow, standard.overflow ? await describeHorizontalOverflow(page) : undefined).toBe(false);
    expect(standard.targets.length).toBeGreaterThan(0);
    const picker = page.getByRole('region', { name: 'Manage data' }).locator('input[type=file]');
    await expect(picker).toBeVisible();
    expect(await picker.evaluate(el => {
      const box = el.getBoundingClientRect();
      const section = el.closest('section')!.getBoundingClientRect();
      return box.left >= section.left && box.right <= section.right + 1;
    })).toBe(true);
    if (enlarged) await testInfo.attach('320px enlarged text backup picker (fictional data)', {
      body: await page.screenshot(), contentType: 'image/png',
    });
    const panel = await openPreferences(page);
    await panel.getByRole('radio', { name: 'Standard' }).press('ArrowRight');
    const compact = panel.getByRole('radio', { name: 'Compact' });
    await expect(compact).toBeChecked();
    await expect(compact).toBeFocused();
    await panel.getByRole('button', { name: 'Save preferences' }).press('Enter');
    await expect(panel.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
    await followTab(page, 'Dashboard');
    const actual = await dashboardMetrics(page);
    expect(actual.margin).toBeLessThan(standard.margin);
    expect(actual.margin).toBeGreaterThan(0);
    expect(actual).toEqual({ ...standard, margin: actual.margin });
  });
}
