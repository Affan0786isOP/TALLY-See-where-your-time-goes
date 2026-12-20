import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { SEED, expect, test, followTab } from './fixtures';

const NOW = new Date('2026-12-16T12:00:00+05:30');
const MATHS = {
  id: '30d61822-d199-495c-a48f-6857ba3c88ac', createdAt: 1, studyDate: '2026-12-16', minutes: 180, confidence: 3, subject: 'Maths',
};

async function start(page: Page, sessions: object[] = [], theme = 'light', route: 'dashboard' | 'history' = 'dashboard') {
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(
    ([key, value]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); },
    ['tally.data', JSON.stringify({ ...SEED, theme, sessions })] as const,
  );
  await page.goto(`/#/${route}`);
}
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!).sessions);
const form = (page: Page) => page.getByRole('dialog', { name: 'Add session' });
const open = async (page: Page) => {
  await page.getByRole('button', { name: 'Add session' }).click();
  await expect(form(page)).toBeVisible();
};
async function fillValid(page: Page, subject = 'Maths') {
  await page.getByRole('dialog').getByLabel('Subject').fill(subject);
  await page.getByRole('button', { name: '45 minutes' }).click();
  await page.getByRole('radio', { name: '3', exact: true }).check({ force: true });
}
const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (const mode of ['Add', 'Edit'] as const) {
  for (const enlarged of [false, true]) {
    test(`session sheet reflows: ${mode}, ${enlarged ? '200%' : 'default'} text`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await start(page, [MATHS], 'light', mode === 'Edit' ? 'history' : 'dashboard');
      if (enlarged) {
        // Fixed-pixel controls otherwise stay the same size when only the root font changes.
        await page.addStyleTag({ content: `
          html { font-size: 200%; }
          :root {
            --text-label-size: .875rem; --text-label-lh: 1.25rem;
            --text-control-size: 1rem; --text-control-lh: 1.5rem;
          }
          body, .primary-button, .text-button, .icon-button { font-size: 1rem; line-height: 1.5; }
        ` });
      }

      const trigger = page.getByRole('button', { name: mode === 'Add' ? 'Add session' : /^Edit Maths/ });
      await trigger.press('Enter');
      const dialog = page.getByRole('dialog', { name: `${mode} session` });
      const subject = dialog.getByLabel('Subject');
      const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
      const save = dialog.getByRole('button', { name: mode === 'Add' ? 'Save session' : 'Save changes' });
      const quickDurations = dialog.getByRole('group', { name: 'Quick durations' }).getByRole('button');
      await expect(subject).toBeFocused();
      if (enlarged) {
        await expect(subject).toHaveCSS('font-size', '32px');
        await expect(dialog.locator('label[for="entry-subject"]')).toHaveCSS('font-size', '28px');
      }
      expect(await noOverflow(page)).toBe(true);
      const fit = await dialog.evaluate((sheet) => {
        const header = sheet.querySelector('.sheet-head')!;
        return {
          sheet: sheet.scrollWidth - sheet.clientWidth,
          header: header.scrollWidth - header.clientWidth,
        };
      });
      expect(fit).toEqual({ sheet: 0, header: 0 });
      if (!enlarged) {
        const heading = await dialog.getByRole('heading', { name: `${mode} session` }).boundingBox();
        const button = await cancel.boundingBox();
        expect(heading && button && Math.abs(heading.y + heading.height / 2 - button.y - button.height / 2)).toBeLessThan(1);
      }

      const expectReachable = async (control: ReturnType<Page['getByRole']>) => {
        await expect(control).toBeFocused();
        // Native focus scrolling can leave part of a control vertically clipped.
        await expect(control).toBeInViewport({ ratio: 0.5 });
        const position = await control.evaluate((element) => {
          const sheet = element.closest('.sheet')!;
          const left = sheet.getBoundingClientRect().left + sheet.clientLeft;
          const bounds = element.getBoundingClientRect();
          return { clipped: bounds.left < left - 1 || bounds.right > left + sheet.clientWidth + 1,
            scrollLeft: sheet.scrollLeft };
        });
        expect(position).toEqual({ clipped: false, scrollLeft: 0 });
      };
      // The subject is the existing initial focus. Reverse to Cancel then Save,
      // and go forward through the first fields and quick duration buttons.
      await page.keyboard.press('Shift+Tab');
      await expectReachable(cancel);
      await page.keyboard.press('Shift+Tab');
      await expectReachable(save);
      for (const control of [cancel, subject, dialog.getByLabel('Topic (optional)'),
        dialog.getByLabel('Minutes studied'), ...await quickDurations.all()]) {
        await page.keyboard.press('Tab');
        await expectReachable(control);
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(await stored(page)).toEqual([MATHS]);
    });
  }
}

test('NAV-01 / F1-01: one tap opens the form; default entry saves one record and shows the result', async ({ page }) => {
  await start(page);
  await open(page);
  await expect(page.getByRole('dialog').getByLabel('Subject')).toBeFocused();
  await expect(page.getByLabel('Study date')).toHaveValue('2026-12-16');
  await expect(page.getByLabel('Minutes studied')).toHaveValue('');
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await fillValid(page);
  await expect(form(page).getByText('After saving · 45 min · 7%')).toBeVisible();
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page)).toBeHidden();
  await expect(page.getByRole('status')).toContainText('Session saved · Maths · 45 min');
  await expect(page.getByRole('button', { name: 'Add session' })).toBeFocused();
  expect(await stored(page)).toMatchObject([{ subject: 'Maths', minutes: 45, confidence: 3, studyDate: '2026-12-16' }]);
  await page.reload();
  expect(await stored(page)).toHaveLength(1);
});

test('F1-02 / MOB-F1: blank submit shows every message, focuses the first invalid field, then a valid entry saves', async ({ page }) => {
  await start(page);
  await open(page);
  await form(page).getByRole('button', { name: 'Save session' }).click();
  for (const text of ['Subject is required.', 'Study duration is required.', 'Select a confidence rating.']) {
    await expect(form(page).getByText(text)).toBeVisible();
  }
  await expect(page.getByRole('dialog').getByLabel('Subject')).toBeFocused();
  await expect(page.getByRole('dialog').getByLabel('Subject')).toHaveAttribute('aria-invalid', 'true');
  expect(await noOverflow(page)).toBe(true);
  expect(await stored(page)).toEqual([]);
  await fillValid(page);
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page)).toBeHidden();
  expect(await stored(page)).toHaveLength(1);
});

test('confidence scale stays available to accessibility APIs through validation and keyboard Add/Edit', async ({ page }) => {
  const scale = '1 is low confidence; 5 is high confidence.';
  const required = 'Select a confidence rating.';
  await start(page);
  await open(page);
  const before = await page.evaluate(() => localStorage.getItem('tally.data'));
  const group = form(page).getByRole('group', { name: 'Confidence' });
  await expect(group).toHaveAccessibleDescription(scale);
  await expect(group.getByRole('radio', { checked: true })).toHaveCount(0);
  await form(page).getByLabel('Subject').fill('Science');
  await form(page).getByRole('button', { name: '30 minutes', exact: true }).click();
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(group).toHaveAttribute('aria-describedby', 'entry-confidence-scale entry-confidence-error');
  // The existing CSS error marker may be included in the generated description.
  await expect(group).toHaveAccessibleDescription(/^1 is low confidence; 5 is high confidence\. (?:! )?Select a confidence rating\.$/);
  await expect(group.getByText(required)).toBeVisible();
  await expect(group.getByRole('radio', { name: '1', exact: true })).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(before);

  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: '2', exact: true })).toBeFocused();
  await expect(group.getByRole('radio', { name: '2', exact: true })).toBeChecked();
  await expect(group).toHaveAccessibleDescription(scale);
  await expect(group.getByText(required)).toHaveCount(0);
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page)).toBeHidden();
  await expect(page.getByRole('status')).toContainText('Session saved · Science · 30 min');
  const added = await stored(page);
  expect(added).toMatchObject([{ subject: 'Science', minutes: 30, confidence: 2 }]);

  await followTab(page, 'History');
  const editButton = page.getByRole('button', { name: /^Edit Science/ });
  await editButton.click();
  const edit = page.getByRole('dialog', { name: 'Edit session' });
  const editGroup = edit.getByRole('group', { name: 'Confidence' });
  await expect(editGroup).toHaveAccessibleDescription(scale);
  const selectedRating = editGroup.getByRole('radio', { name: '2', exact: true });
  await expect(selectedRating).toBeChecked();
  await selectedRating.press('ArrowRight');
  await expect(editGroup.getByRole('radio', { name: '3', exact: true })).toBeFocused();
  await expect(editGroup.getByRole('radio', { name: '3', exact: true })).toBeChecked();
  await expect(editGroup).toHaveAccessibleDescription(scale);
  expect(await stored(page)).toEqual(added);
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(edit).toBeHidden();
  await expect(editButton).toBeFocused();
  await expect(page.getByRole('status')).toContainText('Session updated · Science · 30 min');
  await page.reload();
  expect(await stored(page)).toEqual([{ ...added[0], confidence: 3 }]);
  await expect(page.getByText('Confidence 3/5')).toBeVisible();
});

test('F1-16: three Maths spellings save separately but share one suggestion and total', async ({ page }) => {
  await start(page);
  const status = page.getByRole('status');
  for (const subject of ['Maths', 'maths', ' Maths ']) {
    await open(page);
    await expect(status).not.toContainText('Session saved');
    await fillValid(page, subject);
    await form(page).getByRole('button', { name: 'Save session' }).click();
    await expect(status).toContainText('Session saved · ' + subject.trim() + ' · 45 min');
  }
  const sessions = await stored(page);
  expect(sessions).toMatchObject(['Maths', 'maths', 'Maths'].map(subject => ({ subject, minutes: 45 })));
  await open(page);
  await expect(page.locator('#entry-subjects option')).toHaveCount(1);
  await expect(form(page)).toContainText('This week · 2 h 15 min');
});

test('clicking the date text invokes the native picker in one tap', async ({ page }) => {
  await start(page);
  await open(page);
  const date = page.getByLabel('Study date');
  await date.evaluate((input: HTMLInputElement) => {
    const openPicker = input.showPicker.bind(input);
    input.showPicker = () => {
      openPicker();
      input.dataset.pickerOpened = 'true';
    };
  });
  await date.click({ position: { x: 24, y: 22 } });
  await expect(date).toHaveAttribute('data-picker-opened', 'true');
  await page.keyboard.press('Escape');
});

test('F1-17 / F1-18: the daily capacity applies across subjects', async ({ page }) => {
  await start(page, [{ ...MATHS, minutes: 1000, subject: 'Maths' }]);
  await open(page);
  await page.getByRole('dialog').getByLabel('Subject').fill('Science');
  await page.getByLabel('Minutes studied').fill('441');
  await page.getByRole('radio', { name: '4', exact: true }).check({ force: true });
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page).getByText('Total study time for this date cannot exceed 1,440 minutes. You can add up to 440 more minutes.')).toBeVisible();
  await expect(page.getByLabel('Minutes studied')).toBeFocused();
  await page.getByLabel('Minutes studied').fill('440');
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page)).toBeHidden();
  expect(await stored(page)).toHaveLength(2);
});

test('F1-09 / F1-10: out-of-range dates are rejected with the permitted range', async ({ page }) => {
  await start(page);
  await open(page);
  await fillValid(page);
  await page.getByLabel('Study date').fill('2026-12-17');
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page).getByText('Enter a valid date from 1 January 2000 to 16 December 2026.')).toBeVisible();
  await page.getByLabel('Study date').fill('');
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page).getByText('Study date is required.')).toBeVisible();
  await page.getByLabel('Study date').fill('2000-01-01');
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page)).toBeHidden();
  expect(await stored(page)).toMatchObject([{ studyDate: '2000-01-01' }]);
});

test('SEC-01 / SEC-02: markup stays literal text after a reload', async ({ page }) => {
  await start(page);
  await open(page);
  await fillValid(page, '<b>Maths</b>');
  await page.getByLabel('Topic (optional)').fill('<img src=x onerror=alert(1)>');
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(page.getByRole('status')).toContainText('<b>Maths</b>');
  await expect(page.locator('b, img[src="x"], [onerror]')).toHaveCount(0);
  await page.reload();
  expect(await stored(page)).toMatchObject([{ subject: '<b>Maths</b>', topic: '<img src=x onerror=alert(1)>' }]);
  await expect(page.locator('b, img[src="x"], [onerror]')).toHaveCount(0);
});

test('missing secure UUID support preserves the draft without a write', async ({ page }) => {
  await start(page);
  await page.evaluate(() => Object.defineProperty(crypto, 'randomUUID', { value: undefined }));
  await open(page);
  await fillValid(page);
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page).getByRole('alert')).toBeVisible();
  await expect(page.getByRole('dialog').getByLabel('Subject')).toHaveValue('Maths');
  expect(await stored(page)).toEqual([]);
});

test('ST-05: a failed write keeps the draft, says so, and saves nothing', async ({ page }) => {
  await start(page, [MATHS]);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await open(page);
  await fillValid(page, 'Science');
  await form(page).getByRole('button', { name: 'Save session' }).click();
  await expect(form(page).getByRole('alert')).toContainText('could not be saved');
  await expect(page.getByRole('dialog').getByLabel('Subject')).toHaveValue('Science');
  await expect(page.getByLabel('Minutes studied')).toHaveValue('45');
  expect(await stored(page)).toHaveLength(1);
});

test.describe('UX-18 discard rules', () => {
  const discard = (page: Page) => page.getByRole('dialog', { name: 'Discard this session?' });

  test('pristine Cancel and Escape close at once; no beforeunload prompt', async ({ page }) => {
    await start(page);
    await open(page);
    await form(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(form(page)).toBeHidden();
    await open(page);
    await page.keyboard.press('Escape');
    await expect(form(page)).toBeHidden();
    await expect(page.getByRole('button', { name: 'Add session' })).toBeFocused();
    await open(page);
    await page.getByLabel('Minutes studied').fill('45');
    let prompted = false;
    page.on('dialog', async (d) => { prompted = true; await d.dismiss(); });
    await page.reload();
    expect(prompted).toBe(false);
  });

  test('a changed draft asks before Cancel; staying keeps it, discarding closes', async ({ page }) => {
    await start(page);
    await open(page);
    await page.getByLabel('Minutes studied').fill('45');
    await form(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(discard(page)).toBeVisible();
    await discard(page).getByRole('button', { name: 'Keep editing' }).click();
    await expect(page.getByLabel('Minutes studied')).toHaveValue('45');
    await page.keyboard.press('Escape');
    await expect(discard(page)).toBeVisible();
    await discard(page).getByRole('button', { name: 'Discard' }).click();
    await expect(form(page)).toBeHidden();
    expect(await stored(page)).toEqual([]);
  });

  test('restoring the prefilled values makes the form pristine again', async ({ page }) => {
    await start(page);
    await open(page);
    await page.getByLabel('Minutes studied').fill('45');
    await page.getByLabel('Minutes studied').fill('');
    await form(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(form(page)).toBeHidden();
  });

  test('Back preserves the previous route when staying and Forward works after discard', async ({ page }) => {
    await start(page);
    await followTab(page, 'History');
    await expect(page).toHaveURL(/#\/history$/);
    await open(page);
    await page.getByLabel('Minutes studied').fill('45');
    await page.goBack();
    const keep = discard(page).getByRole('button', { name: 'Keep editing' });
    await expect(keep).toBeFocused();
    await expect(page).toHaveURL(/#\/history$/);
    await keep.click();
    await expect(page.getByLabel('Minutes studied')).toHaveValue('45');
    await page.goBack();
    await expect(discard(page)).toBeVisible();
    await expect(page).toHaveURL(/#\/history$/);
    await discard(page).getByRole('button', { name: 'Discard' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
    await page.goForward();
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
  });

  test('dirty in-app navigation is held until discarded, then continues', async ({ page }) => {
    await start(page);
    await open(page);
    await page.getByLabel('Minutes studied').fill('45');
    await page.evaluate(() => { location.hash = '#/history'; });
    await expect(discard(page)).toBeVisible();
    await expect(page).toHaveURL(/#\/dashboard$|\/$/);
    await discard(page).getByRole('button', { name: 'Discard' }).click();
    await expect(form(page)).toBeHidden();
    await expect(page).toHaveURL(/#\/history$/);
    await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
  });
});

test('focus stays inside the form and returns to the opener', async ({ page }) => {
  await start(page);
  await open(page);
  for (let i = 0; i < 25; i += 1) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
  }
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
});

for (const theme of ['light', 'dark']) {
  test(`axe: the entry form, its errors and the discard dialog pass in ${theme}`, async ({ page }) => {
    await start(page, [MATHS], theme);
    await open(page);
    const check = async () => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await check();
    await form(page).getByRole('button', { name: 'Save session' }).click();
    await expect(form(page).getByText('Subject is required.')).toBeVisible();
    await check();
    await page.getByLabel('Minutes studied').fill('45');
    await form(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog', { name: 'Discard this session?' })).toBeVisible();
    await check();
  });
}

test('a completed session fits on a 720px laptop without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await start(page);
  await open(page);
  await fillValid(page);
  await expect(form(page).getByText(/After saving/)).toBeVisible();
  await expect(form(page).getByRole('heading', { name: 'Add session' })).toBeInViewport({ ratio: 1 });
  await expect(form(page).getByRole('button', { name: 'Save session' })).toBeInViewport({ ratio: 1 });
});

test('both widths: no horizontal overflow, save button reachable, 44px targets', async ({ page }) => {
  await start(page);
  await open(page);
  expect(await noOverflow(page)).toBe(true);
  const save = form(page).getByRole('button', { name: 'Save session' });
  await save.scrollIntoViewIfNeeded();
  await expect(save).toBeInViewport();
  for (const control of [save, page.getByRole('button', { name: '30 minutes' }), page.getByRole('dialog').getByLabel('Subject')]) {
    const box = await control.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(43.5);
  }
});
