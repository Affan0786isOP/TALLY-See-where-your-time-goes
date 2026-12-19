import type { Page } from '@playwright/test';
import { historyH, sampleS } from '../fixtures/history';
import { overnight } from '../fixtures/reminders';
import { expect, SEED, test, followTab } from './fixtures';

async function start(page: Page, sessions: typeof sampleS) {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+05:30'));
  await page.addInitScript(data => {
    if (localStorage.getItem('tally.data') === null) localStorage.setItem('tally.data', data);
  }, JSON.stringify({ ...SEED, sessions }));
  await page.goto('/#/dashboard');
}

const scienceDue = "You haven't studied Science for 3 days. Time to revise it!";
const raw = (page: Page) => page.evaluate(() => localStorage.getItem('tally.data'));

test('F6-06/07/08: changing study dates recomputes the latest practice and deleting all records clears it', async ({ page }) => {
  const recent = { ...sampleS[0]!, subject: 'Science', topic: 'Light' };
  await start(page, [recent, sampleS[2]!]);
  const reminders = page.getByRole('region', { name: 'Time to revise' });
  await expect(reminders).not.toContainText(scienceDue);
  for (const date of ['2026-12-12', '2026-12-16']) {
    await followTab(page, 'History');
    await page.getByRole('button', { name: /^Edit Science.*Light/ }).click();
    const form = page.getByRole('dialog', { name: 'Edit session' });
    await form.getByLabel('Study date').fill(date);
    await form.getByRole('button', { name: 'Save changes' }).click();
    await followTab(page, 'Dashboard');
    if (date === '2026-12-12') await expect(reminders).toContainText(scienceDue);
    else await expect(reminders).toContainText('No revision due');
  }
  for (const topic of ['Light', 'Motion']) {
    await followTab(page, 'History');
    await page.getByRole('button', { name: new RegExp(`^More actions for Science.*${topic}`) }).click();
    await page.getByRole('button', { name: 'Delete session' }).click();
    await page.getByRole('dialog', { name: 'Delete this session?' }).getByRole('button', { name: 'Delete session' }).click();
    await followTab(page, 'Dashboard');
    if (topic === 'Light') await expect(reminders).toContainText(scienceDue);
  }
  await expect(reminders).not.toContainText('Science');
  await expect(page.getByRole('region', { name: 'Weakest subject' })).toContainText('Insufficient data');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});

test('DT-05: resume updates both the week and all revision gaps without writing storage', async ({ page }) => {
  await start(page, overnight);
  const main = page.getByRole('main');
  await expect(main).toContainText('Weekly goal reached!');
  await expect(main).toContainText(/Maths for 6 days/);
  await expect(main.getByRole('region', { name: 'Weakest subject' })).toContainText('Science');
  await expect(main.locator('.revision')).not.toHaveClass(/paired/);
  await expect(main).not.toContainText(/Science for 3 days/);
  const saved = await raw(page);
  const feedback = main.getByTestId('dashboard-feedback-announcement');
  await expect(feedback).toBeEmpty();
  const changes = await feedback.evaluateHandle(el => {
    const messages: string[] = [];
    new MutationObserver(() => messages.push(el.textContent ?? '')).observe(el, {
      subtree: true, childList: true, characterData: true,
    });
    return messages;
  });

  // Jump over midnight without running the pending timer, as in a suspended tab.
  await page.clock.setFixedTime(new Date('2026-12-17T00:01:00+05:30'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(main).toContainText("You're 9 hours short of this week's target.");
  await expect(main).toContainText(/Maths for 7 days[\s\S]*Science[\s\S]*3 days/);
  await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '60');
  await expect(main).not.toContainText('Weekly goal reached!');
  await expect(feedback).toContainText(/9 hours short.*2 subjects due/);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new Event('pageshow'));
  });
  expect(await changes.jsonValue()).toEqual([await feedback.textContent()]);
  expect(await raw(page)).toBe(saved);
});

test('revision feedback and CSV download announce only their own changes', async ({ page }) => {
  await start(page, overnight);
  const main = page.getByRole('main');
  const feedback = main.getByTestId('dashboard-feedback-announcement');
  const csv = main.getByTestId('session-csv-announcement');
  for (const channel of [feedback, csv]) {
    await expect(channel).toHaveCount(1);
    await expect(channel).toHaveAttribute('aria-live', 'polite');
    await expect(channel).toHaveAttribute('aria-atomic', 'true');
    await expect(channel).toBeEmpty();
  }
  const feedbacks = await feedback.evaluateHandle(el => {
    const messages: string[] = [];
    new MutationObserver(() => messages.push(el.textContent ?? '')).observe(el, {
      subtree: true, childList: true, characterData: true,
    });
    return messages;
  });
  const downloads = await csv.evaluateHandle(el => {
    const messages: string[] = [];
    new MutationObserver(() => messages.push(el.textContent ?? '')).observe(el, {
      subtree: true, childList: true, characterData: true,
    });
    return messages;
  });

  const requested = page.waitForEvent('download');
  await main.getByRole('button', { name: /^Export all .* as CSV$/ }).click();
  await requested;
  await expect(csv).toHaveText(/^CSV download requested: tally-sessions-all-.*[.]csv$/);
  const downloadMessage = await csv.textContent();
  await expect(feedback).toBeEmpty();
  expect(await feedbacks.jsonValue()).toEqual([]);
  expect(await downloads.jsonValue()).toEqual([downloadMessage]);

  await page.clock.setFixedTime(new Date('2026-12-17T00:01:00+05:30'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(feedback).toHaveText(/^Updated: You're 9 hours short of this week's target[.] 2 subjects due for revision, longest gap 7 days$/);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new Event('pageshow'));
  });
  expect(await feedbacks.jsonValue()).toEqual([await feedback.textContent()]);
  await expect(csv).toHaveText(downloadMessage!);
  expect(await downloads.jsonValue()).toEqual([downloadMessage]);
});

test('DT-05: rollover waits to announce until the goal dialog closes', async ({ page }) => {
  await start(page, overnight);
  const main = page.locator('main');
  const live = main.getByTestId('dashboard-feedback-announcement');
  await page.getByRole('button', { name: 'Edit goal' }).click();
  await expect(main).toHaveAttribute('inert', '');
  await page.clock.setFixedTime(new Date('2026-12-17T00:01:00+05:30'));
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await expect(main).toContainText('Science for 3 days');
  await expect(live).toBeEmpty();
  await page.keyboard.press('Escape');
  await expect(main).not.toHaveAttribute('inert', '');
  await expect(live).toContainText(/9 hours short.*2 subjects due/);
});

test('5.8: a longer gap produces new feedback even when the due count stays at one', async ({ page }) => {
  await start(page, [sampleS[2]!]);
  const main = page.getByRole('main');
  const feedback = main.getByTestId('dashboard-feedback-announcement');
  await expect(main).toContainText(scienceDue);
  await expect(feedback).toBeEmpty();
  for (const day of [17, 18]) {
    const before = await feedback.textContent();
    await page.clock.setFixedTime(new Date(`2026-12-${day}T12:00:00+05:30`));
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
    await expect(main).toContainText(`Science for ${day - 13} days`);
    await expect(feedback).not.toHaveText(before!);
    await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '60');
  }
});

test('5.8: a goal draft leaves revision and progress intact, and completion keeps Science due', async ({ page }) => {
  await start(page, sampleS);
  const main = page.locator('main');
  const pair = main.locator('.revision.paired');
  await expect(pair.getByRole('region', { name: 'Weakest subject' })).toContainText('Science');
  await expect(pair.getByRole('region', { name: 'Time to revise' })).toContainText(scienceDue);
  const saved = await raw(page);
  await page.getByRole('button', { name: 'Edit goal' }).click();
  const editor = page.getByRole('dialog', { name: 'Edit weekly goal' });
  await editor.getByLabel('Hours').fill('2');
  await expect(editor).toContainText('150%');
  await expect(main).toContainText("You're 7 hours short of this week's target.");
  await expect(main).toContainText(scienceDue);
  expect(await raw(page)).toBe(saved);
  await editor.getByRole('button', { name: 'Save goal' }).click();
  await expect(editor).toBeHidden();
  await expect(main.getByRole('region', { name: 'Your week' })).toContainText('Weekly goal reached! 1 hour over');
  await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '150% · 3 h of 2 h');
  await expect(main).toContainText(scienceDue);
  await page.reload();
  await expect(main).toContainText('Weekly goal reached! 1 hour over');
  await expect(main).toContainText(scienceDue);
  await expect(main).not.toContainText('short of');
});

test('F6-10 / ST-05: an invalid date and a failed retry both preserve the saved feedback', async ({ page }) => {
  await start(page, sampleS);
  const saved = await raw(page);
  const main = page.locator('main');
  await expect(main).toContainText(scienceDue);
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Add session' });
  await form.getByLabel('Subject').fill('Science');
  await form.getByLabel('Minutes studied').fill('30');
  await form.getByRole('radio', { name: '4', exact: true }).check({ force: true });
  const date = form.getByLabel('Study date');
  await date.fill('2026-12-17');
  await form.getByRole('button', { name: 'Save session' }).click();
  await expect(date).toBeFocused();
  await expect(date).toHaveAccessibleDescription(/Enter a valid date from 1 January 2000 to 16 December 2026\.$/);
  await expect(main).toContainText(scienceDue);
  expect(await raw(page)).toBe(saved);
  await date.fill('2026-12-16');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await form.getByRole('button', { name: 'Save session' }).click();
  await expect(form.getByRole('alert')).toBeVisible();
  await expect(form.getByLabel('Subject')).toHaveValue('Science');
  await expect(main).toContainText(scienceDue);
  await expect(main).toContainText("You're 7 hours short of this week's target.");
  expect(await raw(page)).toBe(saved);
});

test('F4-13/14: a hidden Science reminder clears only after a matching edit is saved', async ({ page, isMobile }) => {
  await start(page, historyH);
  const main = page.getByRole('main');
  await expect(main).toContainText(scienceDue);
  await followTab(page, 'History');
  if (isMobile) await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByRole('combobox', { name: 'Subject' }).selectOption({ label: 'Maths' });
  if (isMobile) await page.getByRole('button', { name: 'Show results' }).click();
  await expect(main.getByRole('listitem')).toHaveCount(3);
  await followTab(page, 'Dashboard');
  await expect(main).toContainText(scienceDue);
  await followTab(page, 'History');
  await main.getByRole('button', { name: /^Edit Maths/ }).first().click();
  const form = page.getByRole('dialog', { name: 'Edit session' });
  await form.getByLabel('Subject').fill('Science');
  await form.getByLabel('Minutes studied').fill('90');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(main.getByRole('listitem')).toHaveCount(2);
  await followTab(page, 'Dashboard');
  await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '165');
  await expect(main).not.toContainText(scienceDue);
  await page.reload();
  await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '165');
  await expect(main).not.toContainText(scienceDue);
});
