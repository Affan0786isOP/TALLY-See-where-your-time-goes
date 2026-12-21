import { expect, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

test('the first Tab skips navigation without changing the route or adding history', async ({ page }) => {
  for (const route of ['home', 'dashboard', 'history', 'study-tools', 'about']) {
    // Start a new document each time, without reload's saved focus or a hashchange.
    await page.goto('/?entry=' + route + '#/' + route);
    const title = page.locator('main h1');
    await expect(title).toBeVisible();
    // The asynchronously loaded About heading may already have received focus.
    if (await title.evaluate(el => el === document.activeElement)) await page.locator('.brand').focus();
    const before = await page.evaluate(() => [location.hash, history.length]);
    const skip = page.getByRole('button', { name: 'Skip to main content' });
    if (await page.locator('.brand').evaluate(el => el === document.activeElement)) await page.keyboard.press('Shift+Tab');
    else await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(title).toBeFocused();
    expect(await page.evaluate(() => [location.hash, history.length])).toEqual(before);
  }
});

test('opening a wide viewport closes the drawer and keeps keyboard focus on the current route', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await page.goto('/#/history');
  await page.getByRole('button', { name: 'Open navigation' }).press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Navigation' });
  await expect(drawer).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 720 });
  await expect(drawer).toBeHidden();
  await expect(page.locator('.tabs [aria-current=page]')).toBeFocused();
});

test('editors contain both directions of Tab and quick save goes through validation once', async ({ page }) => {
  await page.goto('/#/dashboard');
  const opener = page.getByRole('button', { name: 'Add session', exact: true });
  await opener.press('Enter');
  const subject = page.locator('#entry-subject');
  await expect(subject).toBeFocused();
  const save = page.getByRole('button', { name: 'Save session' });
  await subject.blur();
  await page.keyboard.press('Shift+Tab');
  await expect(save).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await expect(save).toHaveAttribute('aria-keyshortcuts', 'Control+Enter Meta+Enter');
  await page.locator('#entry-topic').press('Control+Enter');
  await expect(subject).toBeFocused();
  await expect(subject).toHaveAttribute('aria-invalid', 'true');
  await subject.fill('Biology');
  await page.locator('#entry-minutes').fill('20');
  await page.getByRole('radio', { name: '4', exact: true }).check();
  await subject.dispatchEvent('keydown', { key: 'Enter', ctrlKey: true, isComposing: true });
  await expect(subject).toBeVisible();
  await subject.press('Meta+Enter');
  await expect(opener).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!).sessions)).toHaveLength(1);
});

test('walkthrough steps share one Tab stop and arrow selection survives Tab back', async ({ page }) => {
  await page.goto('/#/study-tools');
  const help = page.getByText('Help and walkthrough', { exact: true });
  expect((await help.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await help.press('Enter');
  const steps = page.getByRole('list', { name: 'Walkthrough steps' }).getByRole('button');
  await steps.first().press('ArrowDown');
  await expect(steps.nth(1)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Mark step done' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(steps.nth(1)).toBeFocused();
});

test('Lumi keeps the question visible after a keyboard-sized resize and ignores composition Escape', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/dashboard');
  const launcher = page.locator('#lumi-entry');
  await launcher.click();
  const field = page.getByLabel('Ask Lumi');
  await field.fill('What should I study?');
  await page.setViewportSize({ width: 320, height: 300 });
  await expect(field).toBeInViewport({ ratio: 0.99 });
  await expect(field).toBeFocused();
  await field.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
  await expect(field).toHaveValue('What should I study?');
  await field.press('Escape');
  await expect(launcher).toBeFocused();
  await expect(launcher).toBeInViewport();
  const dock = page.locator('.dock button');
  const [left, right] = await Promise.all([dock.boundingBox(), launcher.boundingBox()]);
  expect(left!.x + left!.width).toBeLessThanOrEqual(right!.x);
  expect(right!.height).toBeGreaterThanOrEqual(44);
});

test('short landscape entry keeps the selected field clear and the save action reachable', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 360 });
  await page.goto('/#/dashboard');
  const viewport = await page.locator('meta[name=viewport]').getAttribute('content');
  expect(viewport).toContain('viewport-fit=cover');
  if (await page.evaluate(() => 'virtualKeyboard' in navigator)) {
    expect(viewport).toContain('interactive-widget=resizes-content');
  }
  expect(viewport).not.toMatch(/maximum-scale|user-scalable/);
  const add = page.getByRole('button', { name: 'Add session', exact: true });
  await expect(add).toHaveCSS('touch-action', 'manipulation');
  await add.click();
  const minutes = page.locator('#entry-minutes');
  await minutes.focus();
  await page.setViewportSize({ width: 667, height: 208 });
  await expect(minutes).toBeInViewport({ ratio: 0.99 });
  await expect(minutes).toHaveAttribute('inputmode', 'numeric');
  await expect(minutes).toHaveAttribute('enterkeyhint', 'done');
  await page.getByRole('button', { name: 'Save session' }).focus();
  await expect(page.getByRole('button', { name: 'Save session' })).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press('Escape');
  await expect(add).toBeFocused();
});

test('phone Focus controls have full-sized editable fields and stay within the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await selectSample(page);
  await page.goto('/#/focus');
  await page.getByRole('button', { name: 'Add a subject (optional)' }).click();
  const topic = page.getByLabel('Topic (optional)');
  await expect(topic).toBeVisible();
  expect((await topic.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await topic.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('goal and exam shortcuts save validated values and restore the initiating control', async ({ page }) => {
  await page.goto('/#/dashboard');
  const edit = page.getByRole('button', { name: 'Edit goal' });
  await edit.press('Enter');
  await page.locator('#goal-hours').fill('4');
  await page.locator('#goal-minutes').fill('30');
  await page.locator('#goal-minutes').press('Control+Enter');
  await expect(edit).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!).goalMinutes)).toBe(270);

  await page.goto('/#/study-tools');
  const add = page.getByRole('button', { name: 'Add exam', exact: true });
  await add.press('Enter');
  const name = page.locator('#exam-name');
  await name.press('Meta+Enter');
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await name.fill('Geometry');
  const date = page.locator('#exam-date');
  await date.fill((await date.getAttribute('min'))!);
  await name.press('Meta+Enter');
  await expect(add).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tally.data')!).exams)).toMatchObject([{ name: 'Geometry' }]);
});

test('an overlay keyboard can pan the visual viewport without resizing the layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 768 });
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const field = page.locator('#entry-minutes');
  await field.focus();
  // Model a 260px visible strip, scrolled down 60px, while layout height stays at 768.
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperties(viewport, {
      offsetTop: { value: 60 }, height: { value: 260 }, scale: { value: 1, configurable: true },
    });
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect.poll(() => field.evaluate(el => {
    const box = el.getBoundingClientRect();
    return box.top >= 60 && box.bottom <= 320;
  })).toBe(true);
  await expect(field).toBeFocused();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'scale', { value: 2 });
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('.modal-backdrop')).toHaveCSS('padding-bottom', '0px');
});
