import type { Page } from '@playwright/test';
import type { Session } from '../../src/domain/session';
import { expect, followTab, SEED, test } from '../e2e/fixtures';
import { selectSample } from '../e2e/profileCrashFixture';

const themes = ['light', 'dark'] as const;
const phone = { name: 'phone', width: 320, height: 700 } as const;
const sizes = [{ name: 'desktop', width: 1280, height: 720 }, phone] as const;

async function capture(page: Page, testInfo: { outputPath: (...segments: string[]) => string }, name: string) {
  await expect(page.locator('html')).toHaveAttribute('data-theme', name.includes('-dark-') ? 'dark' : 'light');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 0));
  const viewport = page.viewportSize();
  // Navigate at 320×700, then capture at 320×document height. The page already
  // reserves bottom padding for the fixed dock, which would otherwise sit at y=700.
  if (viewport?.width === phone.width) {
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: viewport.width, height });
  }
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true, animations: 'disabled' });
  if (viewport?.width === phone.width) await page.setViewportSize(viewport);
}

for (const theme of themes) {
  for (const size of sizes) {
    test(`selected profile gallery ${theme} ${size.name}`, async ({ page }, testInfo) => {
      await page.clock.setFixedTime(new Date('2026-12-19T12:00:00+05:30'));
      await selectSample(page);
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });

      const comparison = page.getByRole('region', { name: 'Study time comparison' });
      await expect(comparison).toBeVisible();
      const activity = page.getByRole('region', { name: 'Daily study activity' });
      await activity.locator('summary').click();
      await expect(activity.getByRole('listitem')).toHaveCount(14);
      await capture(page, testInfo, `profile-dashboard-${theme}-${size.name}`);

      await followTab(page, 'History');
      await expect(page.getByRole('button', { name: /Export all .* sessions as CSV/ })).toBeVisible();
      await capture(page, testInfo, `profile-history-csv-${theme}-${size.name}`);

      await followTab(page, 'Focus');
      await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
      await capture(page, testInfo, `profile-focus-${theme}-${size.name}`);

      await followTab(page, 'Study tools');
      const reports = page.locator('details').filter({ has: page.locator('summary', { hasText: 'Study reports' }) });
      if (!(await reports.evaluate(node => (node as HTMLDetailsElement).open))) {
        await reports.locator('summary').first().click();
      }
      await expect(reports.getByLabel('Planned minutes per day')).toBeVisible();
      await capture(page, testInfo, `profile-study-tools-reports-${theme}-${size.name}`);
    });
  }
}

const science: Session = {
  id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-15', createdAt: 1,
  subject: 'Fictional Science', topic: 'Cells', minutes: 30, confidence: 4,
};
const invalid: Session = { ...science, id: '00000000-0000-4000-8000-000000000002', subject: 'Fictional Maths', minutes: 0 };

for (const theme of themes) {
  for (const size of sizes) {
    test(`legacy recovery gallery ${theme} ${size.name}`, async ({ page }, testInfo) => {
      await page.clock.setFixedTime(new Date('2026-12-19T12:00:00+05:30'));
      await page.addInitScript(raw => localStorage.setItem('tally.data', raw), JSON.stringify({ ...SEED, sessions: [science, invalid] }));
      await page.goto('/#/dashboard');
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await expect(page.getByText(/Some saved sessions could not be recovered\./)).toBeVisible();
      await capture(page, testInfo, `legacy-dashboard-rescue-${theme}-${size.name}`);
      await followTab(page, 'History');
      await expect(page.getByText(/CSV export is unavailable/)).toBeVisible();
      await capture(page, testInfo, `legacy-history-rescue-${theme}-${size.name}`);
    });
  }
}
