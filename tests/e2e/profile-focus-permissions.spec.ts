import type { Page } from '@playwright/test';
import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

type Sound = 'default' | 'enabled' | 'denied';
type Probe = { requests: string[]; contexts: number; denied: number; tones: number };
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const observed = (page: Page) => page.evaluate(() => Reflect.get(window, 'focusProbe') as Probe);

async function observeBrowserAPIs(page: Page, sound: Sound) {
  await page.addInitScript(mode => {
    const probe: Probe = { requests: [], contexts: 0, denied: 0, tones: 0 };
    Object.assign(window, { focusProbe: probe });
    // Expose these entry points even on engines that don't implement them. A call
    // fails the final assertion without letting a real permission prompt open.
    const record = (name: string) => async () => { probe.requests.push(name); };
    class NotificationProbe {
      static permission = 'default';
      static async requestPermission() {
        probe.requests.push('Notification.requestPermission');
        return 'denied';
      }
      constructor() { probe.requests.push('Notification'); }
    }
    Object.defineProperty(window, 'Notification', { configurable: true, value: NotificationProbe });
    Object.defineProperty(window, 'documentPictureInPicture', {
      configurable: true, value: { requestWindow: record('documentPictureInPicture.requestWindow') },
    });
    HTMLVideoElement.prototype.requestPictureInPicture = async () => {
      probe.requests.push('video.requestPictureInPicture');
      throw new DOMException('Blocked', 'NotAllowedError');
    };
    if (typeof ServiceWorkerRegistration !== 'undefined') {
      ServiceWorkerRegistration.prototype.showNotification = record('serviceWorker.showNotification');
    }

    class DeniedContext {
      state = 'suspended';
      constructor() { probe.contexts++; }
      async resume() {
        probe.denied++;
        throw new DOMException('Audio blocked', 'NotAllowedError');
      }
    }
    if (typeof AudioContext === 'undefined') {
      if (mode === 'denied') Object.defineProperty(window, 'AudioContext', { configurable: true, value: DeniedContext });
      return;
    }
    const diagnostics: string[] = [];
    Object.assign(window, { focusAudioDiagnostic: diagnostics });
    const NativeContext = AudioContext;
    const ObservedContext = new Proxy(NativeContext, {
      construct(target, args) {
        diagnostics.push('construct');
        try {
          const ctx = Reflect.construct(target, args, target) as AudioContext;
          probe.contexts++;
          diagnostics.push('created:' + ctx.state);
          ctx.addEventListener('statechange', () => diagnostics.push('state:' + ctx.state));
          const resume = ctx.resume.bind(ctx);
          ctx.resume = () => {
            diagnostics.push('resume:' + ctx.state);
            return resume().then(() => { diagnostics.push('resumed:' + ctx.state); },
              error => { diagnostics.push('resume-failed:' + String(error)); throw error; });
          };
          const create = ctx.createOscillator.bind(ctx);
          ctx.createOscillator = () => {
            diagnostics.push('oscillator:' + ctx.state);
            const oscillator = create();
            const start = oscillator.start.bind(oscillator);
            oscillator.start = (when?: number) => {
              diagnostics.push('start:' + String(when));
              try { start(when); probe.tones++; }
              catch (error) { diagnostics.push('start-failed:' + String(error)); throw error; }
            };
            return oscillator;
          };
          return ctx;
        } catch (error) {
          diagnostics.push('constructor-failed:' + String(error));
          throw error;
        }
      },
    });
    for (const key of ['AudioContext', 'webkitAudioContext']) {
      Object.defineProperty(window, key, {
        configurable: true, value: mode === 'denied' ? DeniedContext : ObservedContext,
      });
    }
  }, sound);
}

async function expectNoPromptControls(page: Page) {
  const name = /picture[- ]in[- ]picture|\bPiP\b|notification|request permission/i;
  for (const role of ['button', 'link', 'checkbox', 'switch'] as const) {
    await expect(page.getByRole(role, { name })).toHaveCount(0);
  }
}

for (const sound of ['default', 'enabled', 'denied'] as const) {
  test(`F-014/F-015 mini timer reaches Review without prompts or study credit (sound ${sound})`, async ({ page }) => {
    const audioAvailable = await page.evaluate(() => typeof AudioContext === 'function');
    if (!audioAvailable && sound === 'enabled') {
      test.info().annotations.push({ type: 'audio', description: 'No Web Audio API. Verify unavailable fallback.' });
    }
    await observeBrowserAPIs(page, sound);
    await page.clock.install();
    const original = await selectSample(page);
    await followTab(page, 'Focus');
    await page.getByLabel('Duration (minutes)').fill('1');
    await button(page, 'Quick settings').click();
    const toggle = page.getByLabel('Completion sound');
    await expect(toggle).not.toBeChecked();
    expect(await observed(page)).toEqual({ requests: [], contexts: 0, denied: 0, tones: 0 });
    if (sound !== 'default') {
      await toggle.click();
      await expect(toggle).toBeChecked();
      if (sound === 'denied' || !audioAvailable) {
        await expect(page.getByText('Sound unavailable. Watch the timer for completion.')).toBeVisible();
        if (sound === 'denied') expect((await observed(page)).denied).toBeGreaterThan(0);
      }
    }
    await expectNoPromptControls(page);
    await button(page, 'Close panel').click();
    await button(page, 'Start').click();
    await expect(button(page, 'Pause')).toBeEnabled();
    await followTab(page, 'History');
    const mini = page.getByRole('complementary', { name: 'Focus timer' });
    await expect(mini).toBeVisible();
    await expect(page).toHaveTitle(/^Focus \d+:\d{2} .*History/);
    await expectNoPromptControls(page);
    await mini.getByRole('button', { name: 'Pause' }).click();
    await expect(page).toHaveTitle(/^Paused Focus .*History/);
    await mini.getByRole('button', { name: 'Resume' }).click();
    await expect(mini.getByRole('button', { name: 'Pause' })).toBeEnabled();
    expect((await observed(page)).tones).toBe(0);
    await page.clock.fastForward(65_000);
    await expect(page).toHaveTitle(/^Focus complete .*History/);
    const review = mini.getByRole('link', { name: /Review Focus/ });
    await expect(review).toBeVisible();
    if (sound === 'enabled' && audioAvailable) {
      // Observe successful native oscillator scheduling, independent of speaker volume.
      try {
        await expect.poll(async () => (await observed(page)).tones).toBeGreaterThan(0);
      } catch (error) {
        throw new Error(String(error) + '\nNative audio diagnostic: ' + JSON.stringify(
          await page.evaluate(() => Reflect.get(window, 'focusAudioDiagnostic'))), { cause: error });
      }
    }
    const rows = page.getByRole('main').getByRole('listitem');
    await expect(rows).toHaveCount(3);
    await review.click();
    await button(page, 'Review').click();
    await expect(page.getByLabel('Minutes')).toHaveValue('1');
    await expectNoPromptControls(page);
    await followTab(page, 'History');
    await expect(rows).toHaveCount(3);
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(original);
    const result = await observed(page);
    expect(result.requests).toEqual([]);
    if (sound === 'default') expect(result.contexts).toBe(0);
    if (sound !== 'enabled' || !audioAvailable) expect(result.tones).toBe(0);
  });
}
