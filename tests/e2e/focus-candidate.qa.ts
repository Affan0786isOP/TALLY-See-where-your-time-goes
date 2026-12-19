import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';

const candidate = '/tests/e2e/fixtures/focus-candidate.html';
const stamp = Date.UTC(2026, 11, 19, 10);
const storageKey = 'tally.data';
const raw = '{"schemaVersion":1,"sessions":[{"id":"f32b5969-cc1c-4896-9643-521958c7e86b","createdAt":1797670800000,"studyDate":"2026-12-19","subject":"Fictional Science","topic":"Cells","minutes":30,"confidence":3}],"goalMinutes":600,"theme":"system","exams":[],"timer":null}';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const timer = (page: Page) => page.getByRole('timer');
const openCandidate = (page: Page) => page.goto(candidate + '#/focus');
const storage = (page: Page) => page.evaluate(key => localStorage.getItem(key), storageKey);

test('countdown pauses, resumes and survives route and page reload; one review is separate from study records', async ({ page }) => {
  await page.addInitScript(({ key, value }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  }, { key: storageKey, value: raw });
  await openCandidate(page);
  await button(page, 'Start').waitFor();
  await page.clock.install({ time: stamp });
  await page.getByLabel('Duration (minutes)').fill('1');
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await page.clock.fastForward(10_000);
  await button(page, 'Pause').click();
  await expect(button(page, 'Resume')).toBeVisible();
  await followTab(page, 'History');
  await expect(page.getByRole('heading', { name: 'History', level: 1 })).toBeVisible();
  await expect(page.getByRole('listitem').getByText('Fictional Science')).toBeVisible();
  await followTab(page, 'Focus');
  await expect(button(page, 'Resume')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Resume')).toBeVisible();
  await button(page, 'Resume').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await page.clock.fastForward(65_000);
  await expect(button(page, 'Pending reviews (1)')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Pending reviews (1)')).toBeVisible();
  await button(page, 'Review').click();
  await expect(page.getByText('This review did not add any study sessions.')).toBeVisible();
  expect(await storage(page)).toBe(raw);
  await button(page, 'Close panel').click();
  await button(page, 'Discard timer').click();
  await button(page, 'Confirm discard').click();
  await expect(button(page, 'Start')).toBeVisible();
  expect(await storage(page)).toBe(raw);
});

test('a stale discard confirmation cannot erase a replacement timer from another tab', async ({ page, context }) => {
  await openCandidate(page);
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await button(page, 'Discard timer').click();
  const peer = await context.newPage();
  try {
    await openCandidate(peer);
    await expect(button(peer, 'Pause')).toBeVisible();
    await button(peer, 'Discard timer').click();
    await button(peer, 'Confirm discard').click();
    await expect(button(peer, 'Start')).toBeVisible();
    await button(peer, 'Start').click();
    await expect(button(peer, 'Pause')).toBeVisible();
    await page.bringToFront();
    await expect(button(page, 'Confirm discard')).toBeDisabled({ timeout: 8_000 });
    await expect(page.getByText('The timer changed. Close this panel and check the current timer.')).toBeVisible();
    await peer.reload();
    await expect(button(peer, 'Pause')).toBeVisible();
    expect(await storage(page)).toBeNull();
  } finally {
    await peer.close();
  }
});

test('unavailable Focus storage refuses a start; normal production boot has no Focus route', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined });
  });
  await openCandidate(page);
  await expect(page.getByText('Focus storage could not be verified. No timer changes are available.')).toBeVisible();
  await expect(timer(page)).toHaveCount(0);
  await expect(button(page, 'Start')).toHaveCount(0);
  await page.goto('/#/focus');
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Focus', level: 1 })).toHaveCount(0);
});

test('an ambiguous write requires a fresh explicit read and is not replayed', async ({ page }) => {
  await page.addInitScript(() => {
    const complete = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
    if (!complete?.set || !complete.get) throw new Error('Expected the native transaction event property.');
    const audit = { withheld: 0, mutations: 0 };
    Object.defineProperty(window, '__focusDeadlineAudit', { value: audit });
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
      configurable: true,
      get: complete.get,
      set(this: IDBTransaction, handler: (ev: Event) => void) {
        if (this.mode !== 'readwrite' || !this.objectStoreNames.contains('focus')) {
          complete.set!.call(this, handler);
          return;
        }
        audit.mutations++;
        if (audit.mutations !== 1) {
          complete.set!.call(this, handler);
          return;
        }
        // The native transaction really completes. Simulate a completion
        // notification that does not reach the adapter before its deadline.
        complete.set!.call(this, () => { audit.withheld++; });
      },
    });
  });
  const audit = () => page.evaluate(() => Reflect.get(window, '__focusDeadlineAudit'));
  await openCandidate(page);
  await button(page, 'Start').waitFor();
  await page.clock.install({ time: stamp });
  await button(page, 'Start').click();
  await expect.poll(audit).toEqual({ withheld: 1, mutations: 1 });
  await page.clock.fastForward(2200);
  await expect(page.getByText('Focus did not confirm the change. Check storage before trying again.')).toBeVisible();
  await expect(button(page, 'Pause')).toHaveCount(0);
  await page.clock.fastForward(4000);
  await expect(button(page, 'Retry storage check')).toBeVisible();
  expect(await audit()).toEqual({ withheld: 1, mutations: 1 });
  await button(page, 'Retry storage check').click();
  await expect(button(page, 'Pause')).toBeVisible();
  expect(await audit()).toEqual({ withheld: 1, mutations: 1 });
  expect(await storage(page)).toBeNull();
});

test('an expired timer does not automatically replay an aborted, unacknowledged completion', async ({ page }) => {
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.put;
    const abort = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'onabort');
    if (!abort?.set || !abort.get) throw new Error('Expected the native abort event property.');
    const audit = { puts: 0, aborted: 0 };
    const interrupted = new WeakSet<IDBTransaction>();
    Object.defineProperty(window, '__focusReplayAudit', { value: audit });
    Object.defineProperty(IDBTransaction.prototype, 'onabort', {
      configurable: true,
      get: abort.get,
      set(this: IDBTransaction, handler: (ev: Event) => void) {
        abort.set!.call(this, (event: Event) => { if (!interrupted.has(this)) handler.call(this, event); });
      },
    });
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<typeof original>) {
      const request = original.apply(this, args);
      if (this.name === 'focus' && ++audit.puts === 2) {
        const tx = this.transaction;
        interrupted.add(tx);
        tx.addEventListener('abort', () => { audit.aborted++; }, { once: true });
        request.addEventListener('success', () => tx.abort(), { once: true });
      }
      return request;
    };
  });
  const audit = () => page.evaluate(() => Reflect.get(window, '__focusReplayAudit'));
  await openCandidate(page);
  await button(page, 'Start').waitFor();
  await page.clock.install({ time: stamp });
  await page.getByLabel('Duration (minutes)').fill('1');
  await button(page, 'Start').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await page.clock.fastForward(65_000);
  await expect.poll(audit).toEqual({ puts: 2, aborted: 1 });
  await page.clock.fastForward(2200);
  await button(page, 'Retry storage check').click();
  await expect(button(page, 'Check timer')).toBeVisible();
  await page.clock.fastForward(4000);
  expect(await audit()).toEqual({ puts: 2, aborted: 1 });
  await button(page, 'Check timer').click();
  await expect(button(page, 'Pending reviews (1)')).toBeVisible();
  expect(await audit()).toEqual({ puts: 3, aborted: 1 });
});
