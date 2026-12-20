import { expect, test, type Page } from '@playwright/test';
import { followTab } from './fixtures';
import { selectSample } from './profileCrashFixture';

// Selected-profile acceptance for docs/planning/v1.3.0-focus-timer.md (FT-01..FT-20).
// profile-focus.spec.ts already covers the basic countdown/stopwatch flow, manual Pomodoro overdue,
// pinned routine reload, denied fullscreen while paused, Dashboard shortcut and reset-during-completion (FT-20).
// Everything here is additive. Sample data has 3 History sessions; no test below may change that.

const MINUTE = 60_000;
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const mode = (page: Page, name: 'Countdown' | 'Pomodoro' | 'Stopwatch') => page.getByText(name, { exact: true });
const options = (page: Page) => page.getByRole('region', { name: 'Focus options' });
const panel = (page: Page) => page.locator('.focus-candidate-panel');

async function expectHistoryUntouched(page: Page) {
  await followTab(page, 'History');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
}

async function startRunning(page: Page, action = 'Start') {
  await button(page, action).click();
  // The clock must stay in place until the asynchronous timer write settles.
  await expect(button(page, 'Pause')).toBeEnabled();
}

async function startManualPomodoro(page: Page) {
  await mode(page, 'Pomodoro').click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await startRunning(page);
}

async function finishCountdown(page: Page) {
  await startRunning(page);
  await page.clock.fastForward(26 * MINUTE);
  await expect(page).toHaveTitle(/^Focus complete/);
}

test('FT-01 a new student starts the default 25:00 countdown with one tap at 320px and no scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await selectSample(page);
  await followTab(page, 'Focus');
  await expect(page.getByLabel('Duration (minutes)')).toHaveValue('25');
  await expect(page.getByRole('timer', { name: 'Remaining time' })).toContainText('25:00');
  await expect(panel(page)).toHaveCount(0);
  await expect(button(page, 'Start')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await expect(page).toHaveTitle(/^Focus (25:00|24:\d{2})/);
  await expectHistoryUntouched(page);
});

test('FT-02 a saved fullscreen Dashboard destination falls back to the same running Focus timer when denied', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await button(page, 'Quick settings').click();
  await page.getByLabel('Start from Dashboard').selectOption('fullscreen');
  await button(page, 'Close panel').click();
  await followTab(page, 'Dashboard');
  await page.reload();
  await page.evaluate(() => {
    Element.prototype.requestFullscreen = async () => { throw Error('Denied'); };
  });
  await button(page, 'Start focus').click();
  await expect(page).toHaveURL(/#\/focus$/);
  await expect(page.getByText('Browser fullscreen was blocked. Showing expanded focus view.')).toBeVisible();
  await expect(button(page, 'Exit fullscreen')).toBeVisible();
  await expect(page).toHaveTitle(/^Focus (25:00|24:\d{2})/);
  await button(page, 'Pause').click();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Resume')).toBeEnabled();
  await expect(button(page, 'Fullscreen')).toBeVisible();
  await expectHistoryUntouched(page);
});

test('FT-03 the subject stays optional and can be corrected while running, paused and in review', async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await expect(page.getByRole('heading', { name: 'Ready to focus' })).toBeVisible();
  const field = page.getByRole('combobox', { name: 'Subject (optional)' });
  await button(page, 'Add a subject (optional)').click();
  await field.fill('Chemistry');
  await button(page, 'Apply').click();
  await expect(page.getByRole('heading', { name: 'Chemistry' })).toBeVisible();
  await button(page, 'Start').click();
  await button(page, 'Edit subject').click();
  await field.fill('Physics');
  await button(page, 'Apply').click();
  await expect(page.getByRole('heading', { name: 'Physics' })).toBeVisible();
  await expect(button(page, 'Pause')).toBeEnabled();
  await page.clock.fastForward(2 * MINUTE);
  await button(page, 'Pause').click();
  await expect(button(page, 'Resume')).toBeEnabled();
  await button(page, 'Edit subject').click();
  await field.fill('Maths');
  await button(page, 'Apply').click();
  await expect(page.getByRole('heading', { name: 'Maths' })).toBeVisible();
  await startRunning(page, 'Resume');
  await page.clock.fastForward(MINUTE);
  await button(page, 'Finish').click();
  await button(page, 'Review').click();
  const subject = page.getByLabel('Subject', { exact: true });
  await expect(subject).toHaveValue('Maths');
  await subject.fill('Biology');
  await expect(button(page, 'Review changes')).toBeDisabled();
  await page.getByRole('radio', { name: '4', exact: true }).check();
  await button(page, 'Review changes').click();
  await expect(page.getByRole('heading', { name: 'Prepared study records' })).toBeVisible();
  await expect(page.getByText('Biology').first()).toBeVisible();
  await expectHistoryUntouched(page);
});

test('FT-04 routines can be created, edited, deleted and pinned with a replace prompt for the fourth pin', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await button(page, 'Presets').click();
  await expect(page.getByText('No custom presets saved yet.')).toBeVisible();
  for (const [name, minutes] of [['Alpha', '11'], ['Bravo', '12'], ['Charlie', '13'], ['Delta', '14']] as const) {
    await page.getByLabel('Duration (minutes)').fill(minutes);
    await page.getByLabel('Preset name').fill(name);
    await button(page, 'Save current setup').click();
    await expect(button(page, `Pin ${name}`)).toBeVisible();
  }
  for (const name of ['Alpha', 'Bravo', 'Charlie']) {
    await button(page, `Pin ${name}`).click();
    await expect(button(page, `Unpin ${name}`)).toBeVisible();
  }
  await button(page, 'Pin Delta').click();
  await expect(page.getByText('3 presets pinned. Choose one to replace with Delta:')).toBeVisible();
  await button(page, 'Replace Alpha').click();
  await expect(button(page, 'Unpin Delta')).toBeVisible();
  await expect(button(page, 'Pin Alpha')).toBeVisible();
  await button(page, 'Edit Bravo').click();
  await page.getByLabel('Preset name').fill('Bravo II');
  await button(page, 'Save changes').click();
  await expect(button(page, 'Unpin Bravo II')).toBeVisible();
  await button(page, 'Delete Alpha').click();
  await expect(button(page, 'Pin Alpha')).toHaveCount(0);
  await button(page, 'Close panel').click();
  await page.reload();
  await expect(options(page).getByRole('button', { name: 'Delta', exact: true })).toBeVisible();
  await expect(options(page).getByRole('button', { name: 'Alpha', exact: true })).toHaveCount(0);
  await options(page).getByRole('button', { name: 'Charlie', exact: true }).click();
  await expect(page.getByLabel('Duration (minutes)')).toHaveValue('13');
  await expect(button(page, 'Start')).toBeEnabled();
  await expect(button(page, 'Pause')).toHaveCount(0);
  await expectHistoryUntouched(page);
});

test('FT-05 the Classic Pomodoro estimate finishes 130 minutes after a 4:00pm start', async ({ page }) => {
  // 10:30 UTC is 16:00 in the Asia/Kolkata test timezone: 4 x 25 focus + 3 x 5 + 15 break minutes.
  await page.clock.setFixedTime(new Date('2026-03-02T10:30:00Z'));
  await selectSample(page);
  await followTab(page, 'Focus');
  await mode(page, 'Pomodoro').click();
  await page.getByRole('radio', { name: /Manual/ }).click();
  await button(page, 'Presets').click();
  await button(page, 'Classic · 25 min focus').click();
  const estimate = page.getByRole('group', { name: 'Estimated session' });
  await expect(estimate).toContainText('Planned focus');
  await expect(estimate.locator('time')).toHaveText(/^(6:10 ?(pm|PM)|18:10)/);
  await expect(button(page, 'Start')).toBeEnabled();
});

test('FT-06 the first Pomodoro visit offers three unselected transition choices that never start the timer', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  const prompt = page.getByText('How should your Pomodoro rounds work?');
  await expect(prompt).toHaveCount(0);
  await mode(page, 'Pomodoro').click();
  await expect(prompt).toBeVisible();
  const choices = [/Manual/, /Auto breaks/, /Fully automatic/];
  for (const name of choices) await expect(page.getByRole('radio', { name })).not.toBeChecked();
  await expect(button(page, 'Start')).toBeDisabled();
  await page.getByRole('radio', { name: /Auto breaks/ }).click();
  await expect(prompt).toHaveCount(0);
  await expect(button(page, 'Auto breaks')).toBeVisible();
  await expect(button(page, 'Start')).toBeEnabled();
  await expect(button(page, 'Pause')).toHaveCount(0);
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Pause')).toBeVisible();
  await expect(prompt).toHaveCount(0);
  await expectHistoryUntouched(page);
});

test('FT-07 a transition change applies at the next boundary without restarting the running round', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await startManualPomodoro(page);
  await button(page, 'Manual').click();
  await panel(page).getByRole('button', { name: /^Auto breaks/ }).click();
  await expect(button(page, 'Auto breaks')).toBeVisible();
  await expect(button(page, 'Pause')).toBeVisible();
  await expect(page.getByText('Round 1 of 4', { exact: true })).toBeVisible();
  await page.clock.setFixedTime(new Date(Date.now() + 26 * MINUTE));
  await page.reload();
  await expect(button(page, 'Skip break')).toBeVisible();
  await expect(button(page, 'Start break')).toHaveCount(0);
  await expect(page.getByText('Short break', { exact: true })).toBeVisible();
});

test('FT-07 changing transitions while a break is waiting does not start it', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await startManualPomodoro(page);
  await page.clock.setFixedTime(new Date(Date.now() + 26 * MINUTE));
  await page.reload();
  await expect(button(page, 'Start break')).toBeVisible();
  await button(page, 'Manual').click();
  await panel(page).getByRole('button', { name: /^Fully automatic/ }).click();
  await expect(button(page, 'Fully automatic')).toBeVisible();
  await expect(button(page, 'Start break')).toBeVisible();
  await expect(button(page, 'Pause')).toHaveCount(0);
});

test('FT-08 and FT-09 grouped and separate layouts keep the measured total and an unfinished round can be excluded', async ({ page }) => {
  // Grouping depends on both rounds ending on the same local date.
  await page.clock.install({ time: new Date('2026-03-02T10:30:00Z') });
  await selectSample(page);
  await followTab(page, 'Focus');
  await startManualPomodoro(page);
  await page.clock.fastForward(26 * MINUTE);
  await startRunning(page, 'Start break');
  await page.clock.fastForward(6 * MINUTE);
  await startRunning(page, 'Start focus');
  await page.clock.fastForward(12 * MINUTE);
  await button(page, 'Finish').click();
  await button(page, 'Review').click();
  const measured = page.getByText(/^Included measured time:/);
  const sessions = page.getByRole('group', { name: /^Session \d+ \(/ });
  const minutes = () => page.getByLabel('Minutes').evaluateAll(fields => fields.map(field => (field as HTMLInputElement).value));
  await expect(measured).toHaveText(/22\d\d sec \(37 min proposed\)/);
  await expect(sessions).toHaveCount(1);
  expect(await minutes()).toEqual(['37']);
  await page.getByText('Separate', { exact: true }).click();
  await expect(sessions).toHaveCount(2);
  expect(await minutes()).toEqual(['25', '12']);
  await expect(measured).toHaveText(/22\d\d sec \(37 min proposed\)/);
  const unfinished = page.getByRole('checkbox', { name: /^Round 2:/ });
  await unfinished.uncheck();
  await expect(measured).toHaveText(/1500 sec \(25 min proposed\)/);
  await expect(sessions).toHaveCount(1);
  await unfinished.check();
  await expect(measured).toHaveText(/22\d\d sec \(37 min proposed\)/);
  await page.getByText('Grouped', { exact: true }).click();
  await expect(sessions).toHaveCount(1);
  expect(await minutes()).toEqual(['37']);
});

test('FT-09 finishing during a break adds no extra focus time to the review', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await startManualPomodoro(page);
  await page.clock.setFixedTime(new Date(Date.now() + 26 * MINUTE));
  await page.reload();
  await button(page, 'Start break').click();
  await expect(button(page, 'Skip break')).toBeVisible();
  await button(page, 'Finish').click();
  await button(page, 'Review').click();
  await expect(page.getByRole('checkbox', { name: /^Round \d+:/ })).toHaveCount(1);
  await expect(page.getByText(/^Included measured time: 1500 sec \(25 min proposed\)/)).toBeVisible();
});

test('FT-10 a stopwatch under one minute has nothing to save and 100 seconds proposes two minutes', async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await mode(page, 'Stopwatch').click();
  await startRunning(page);
  await page.clock.fastForward(45_000);
  await button(page, 'Finish').click();
  await button(page, 'Review').click();
  await expect(page.getByText(/No eligible sessions to save/)).toBeVisible();
  await expect(button(page, 'Review changes')).toBeDisabled();
  await button(page, 'Close panel').click();
  await button(page, 'Discard timer').click();
  await button(page, 'Confirm discard').click();
  await startRunning(page);
  await page.clock.fastForward(100_000);
  await button(page, 'Finish').click();
  await button(page, 'Review').click();
  await expect(page.getByText(/^Included measured time: 10\d sec \(2 min proposed\)/)).toBeVisible();
  await expect(page.getByLabel('Minutes')).toHaveValue('2');
});

test('FT-11 countdown and Pomodoro setup reject out-of-range and non-integer values', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  const duration = page.getByLabel('Duration (minutes)');
  const error = page.getByText('Enter a whole number from 1 to 240.');
  for (const invalid of ['0', '241', '12.5', '']) {
    await duration.fill(invalid);
    await expect(error).toBeVisible();
    await expect(button(page, 'Start')).toBeDisabled();
  }
  await duration.fill('240');
  await expect(error).toHaveCount(0);
  await expect(button(page, 'Start')).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Increase duration by 5 minutes' })).toBeDisabled();
  await duration.fill('1');
  await expect(page.getByRole('button', { name: 'Decrease duration by 5 minutes' })).toBeDisabled();
  await mode(page, 'Pomodoro').click();
  await button(page, 'Quick settings').click();
  await page.getByLabel('Focus (minutes)').fill('12.5');
  await page.getByLabel('Short break (minutes)').fill('61');
  await page.getByLabel('Long break (minutes)').fill('0');
  const rounds = page.getByRole('textbox', { name: 'Rounds', exact: true });
  await rounds.fill('13');
  await button(page, 'Apply').click();
  await expect(page.getByText('Enter a whole number from 1 to 120.')).toBeVisible();
  await expect(page.getByText('Enter a whole number from 1 to 60.')).toHaveCount(2);
  await expect(page.getByText(/Enter a whole number from 1 to 12\./)).toBeVisible();
  await page.getByLabel('Focus (minutes)').fill('120');
  await page.getByLabel('Short break (minutes)').fill('60');
  await page.getByLabel('Long break (minutes)').fill('60');
  await rounds.fill('12');
  await button(page, 'Apply').click();
  await expect(panel(page)).toHaveCount(0);
});

test('FT-12 a 25-hour stopwatch keeps its measured time and refuses to save 1,500 minutes without splitting', async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await mode(page, 'Stopwatch').click();
  await startRunning(page);
  await page.clock.fastForward(25 * 60 * MINUTE);
  await button(page, 'Finish').click();
  await button(page, 'Review').click();
  await expect(page.getByText(/^Included measured time: 9000\d sec \(1500 min proposed\)/)).toBeVisible();
  await expect(page.getByRole('group', { name: /^Session \d+ \(/ })).toHaveCount(1);
  const minutes = page.getByLabel('Minutes');
  await expect(minutes).toHaveValue('1500');
  await page.getByRole('textbox', { name: 'Subject', exact: true }).fill('Physics');
  await expect(page.getByText('Enter a whole number from 1 to 1,440 minutes.')).toBeVisible();
  await expect(button(page, 'Review changes')).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'Prepared study records' })).toHaveCount(0);
  await minutes.fill('90');
  await page.getByRole('radio', { name: '4', exact: true }).check();
  await button(page, 'Review changes').click();
  await expect(page.getByRole('heading', { name: 'Prepared study records' })).toBeVisible();
  await expectHistoryUntouched(page);
});

test('FT-13 two closed reviews stay pending after a restart and do not change History', async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await finishCountdown(page);
  await button(page, 'New timer').click();
  await finishCountdown(page);
  await expect(button(page, 'Pending reviews (2)')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Pending reviews (2)')).toBeVisible();
  await followTab(page, 'Dashboard');
  await expect(page.getByRole('link', { name: 'Review Focus (2)' })).toBeVisible();
  await expectHistoryUntouched(page);
});

test('FT-14 an overdue timer recovers without a dialog and repeated refreshes do not duplicate the draft', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await startRunning(page);
  await page.clock.setFixedTime(new Date(Date.now() + 26 * MINUTE));
  for (let refresh = 0; refresh < 3; refresh += 1) {
    await page.reload();
    await expect(page).toHaveTitle(/^Focus complete/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(button(page, 'Pending reviews (1)')).toBeVisible();
    await expect(button(page, 'Review')).toBeVisible();
  }
  await expectHistoryUntouched(page);
});

test('FT-16 the mini timer pauses, resumes and opens Focus from the Dashboard', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await button(page, 'Quick settings').click();
  await page.getByLabel('Start from Dashboard').selectOption('mini');
  await button(page, 'Close panel').click();
  await followTab(page, 'Dashboard');
  await button(page, 'Start focus').click();
  const mini = page.getByRole('complementary', { name: 'Focus timer' });
  await expect(page).toHaveURL(/#\/dashboard$/);
  await expect(mini.getByRole('link', { name: /^Focus (25:00|24:\d{2})/ })).toBeVisible();
  await mini.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(mini.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await mini.getByRole('link', { name: /Focus/ }).click();
  await expect(page).toHaveURL(/#\/focus$/);
  await expect(button(page, 'Resume')).toBeEnabled();
  await expect(page).toHaveTitle(/^Paused Focus /);
});

test('FT-17 expanded Focus stays open across a phase change and still offers Review', async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await page.evaluate(() => {
    Element.prototype.requestFullscreen = async () => { throw Error('Denied'); };
  });
  await startManualPomodoro(page);
  await button(page, 'Fullscreen').click();
  await expect(page.getByText(/Showing expanded focus view/)).toBeVisible();
  await page.clock.fastForward(26 * MINUTE);
  await expect(button(page, 'Start break')).toBeVisible();
  await expect(button(page, 'Exit fullscreen')).toBeVisible();
  await button(page, 'Finish').click();
  await expect(button(page, 'Review')).toBeVisible();
  await expect(button(page, 'Exit fullscreen')).toBeVisible();
});

test('FT-18 a finished countdown stops at zero with sound off by default and a stopwatch has no sound setting', async ({ page }) => {
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await mode(page, 'Stopwatch').click();
  await button(page, 'Quick settings').click();
  await expect(page.getByLabel('Completion sound')).toHaveCount(0);
  await button(page, 'Close panel').click();
  await mode(page, 'Countdown').click();
  await finishCountdown(page);
  await expect(page.getByRole('timer', { name: 'Remaining time' })).toContainText('00:00');
  await expect(button(page, 'Review')).toBeVisible();
  await button(page, 'Quick settings').click();
  await expect(page.getByLabel('Completion sound')).not.toBeChecked();
  await expectHistoryUntouched(page);
});

test('FT-19 the mode choice, stepper and digits are locked while a timer exists', async ({ page }) => {
  await selectSample(page);
  await followTab(page, 'Focus');
  await expect(page.getByRole('button', { name: 'Increase duration by 5 minutes' })).toBeVisible();
  await button(page, 'Start').click();
  await button(page, 'Pause').click();
  for (const name of ['Countdown', 'Pomodoro', 'Stopwatch']) {
    await expect(page.getByRole('radio', { name })).toBeDisabled();
  }
  await expect(page.getByText('Finish or discard to change mode.')).toBeVisible();
  await expect(page.getByLabel('Duration (minutes)')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Increase duration by 5 minutes' })).toHaveCount(0);
  await expect(page.getByRole('timer').getByRole('textbox')).toHaveCount(0);
  await button(page, 'Discard timer').click();
  await button(page, 'Confirm discard').click();
  await expect(page.getByRole('radio', { name: 'Pomodoro' })).toBeEnabled();
  await expect(page.getByLabel('Duration (minutes)')).toBeVisible();
});

test('FT-18 denied audio leaves completion visible and review usable', async ({ page }) => {
  await page.addInitScript(() => {
    class DeniedAudio {
      constructor() { throw new DOMException('Audio blocked', 'NotAllowedError'); }
    }
    for (const name of ['AudioContext', 'webkitAudioContext']) {
      Object.defineProperty(window, name, { configurable: true, value: DeniedAudio });
    }
  });
  await page.clock.install();
  await selectSample(page);
  await followTab(page, 'Focus');
  await button(page, 'Quick settings').click();
  await page.getByLabel('Completion sound').click();
  await expect(page.getByLabel('Completion sound')).toBeChecked();
  await expect(page.getByText('Sound unavailable. Watch the timer for completion.')).toBeVisible();
  await button(page, 'Close panel').click();
  await finishCountdown(page);
  await button(page, 'Review').click();
  await expect(page.getByLabel('Minutes')).toHaveValue('25');
  await expectHistoryUntouched(page);
});
