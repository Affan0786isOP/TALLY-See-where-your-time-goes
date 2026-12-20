import AxeBuilder from '@axe-core/playwright';
import { SEED, expect, test, followTab, primaryNavigation } from './fixtures';

const seed = (theme: string) => JSON.stringify({ ...SEED, theme });

test.describe('navigation', () => {
  test('NAV: explicit hash opens Dashboard; Study tools joins the tabs because exams ship', async ({ page }) => {
    await page.goto('/#/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    const tabs = (await primaryNavigation(page)).getByRole('link');
    await expect(tabs).toHaveText(['Home', 'Dashboard', 'History', 'Study tools', 'About']);
    await expect(tabs.filter({ hasText: /^Dashboard$/ })).toHaveAttribute('aria-current', 'page');
  });

  test('NAV: tab click changes hash and heading; unknown and unavailable hashes fall back', async ({ page }) => {
    await page.goto('/#/dashboard');
    await followTab(page, 'History');
    await expect(page).toHaveURL(/#\/history$/);
    await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
    for (const hash of ['#/nope', '#/timer', '#/missing']) {
      await page.goto(`/${hash}`);
      await page.reload();
      await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    }
  });

  test('NAV-06: reload keeps History active', async ({ page }) => {
    await page.goto('/#/history');
    await page.reload();
    await expect(page).toHaveURL(/#\/history$/);
    await expect((await primaryNavigation(page)).getByRole('link', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  });

  test('back and forward follow hash history', async ({ page }) => {
    await page.goto('/#/dashboard');
    await followTab(page, 'History');
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await page.goForward();
    await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
  });
});

test.describe('theme', () => {
  test('follows the device until an explicit choice, then remembers it', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/#/dashboard');
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(root).toHaveAttribute('data-theme', 'light');
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem('tally.data'))) ?? '{}').theme).toBe('light');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(root).toHaveAttribute('data-theme', 'light'); // explicit choice ignores the device
    await page.reload();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use system theme' })).toHaveCount(0);
  });

  test('explicit choice persists across reload and paints before React', async ({ page }) => {
    await page.addInitScript((value) => {
      if (!localStorage.getItem('tally.data')) localStorage.setItem('tally.data', value);
    }, seed('dark'));
    await page.route('**/assets/*.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' })); // app never runs: pre-paint script alone must set the theme
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#191817');
    expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe('dark');
  });

  test('unsupported versions follow the system before React starts', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.addInitScript(() => {
      localStorage.setItem('tally.data', JSON.stringify({ schemaVersion: 2, theme: 'dark' }));
    });
    await page.route('**/assets/*.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.goto('/#/dashboard');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('the 44px keyboard toggle keeps focus and changes the theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/#/dashboard');
    const toggle = page.getByRole('button', { name: /Switch to (dark|light) theme/ });
    const box = (await toggle.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeFocused();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('pointer reveal captures the old palette before switching in either direction', async ({ page, isMobile }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
    await page.goto('/#/dashboard');
    await page.evaluate(() => {
      const root = document.documentElement;
      const animate = SVGElement.prototype.animate;
      SVGElement.prototype.animate = function (...args) {
        if (this.closest('.theme-toggle')) root.dataset.iconAnimated = 'true';
        return animate.apply(this, args);
      };
      const start = document.startViewTransition.bind(document);
      document.addEventListener('click', event => {
        root.dataset.pointer = `${event.clientX}px ${event.clientY}px`;
      }, true);
      document.startViewTransition = (update) => {
        delete root.dataset.revealFinished;
        const transition = start(() => {
          root.dataset.beforeReveal = root.dataset.theme;
          if (typeof update === 'function') return update();
        });
        void transition.finished.then(() => { root.dataset.revealFinished = 'true'; });
        return transition;
      };
    });
    for (const [from, to] of [['light', 'dark'], ['dark', 'light']] as const) {
      const button = page.getByRole('button', { name: `Switch to ${to} theme` });
      const position = { x: 15, y: 18 };
      if (isMobile) await button.tap({ position });
      else await button.click({ position });
      const root = page.locator('html');
      await expect(root).toHaveAttribute('data-theme', to);
      await expect(root).toHaveAttribute('data-before-reveal', from);
      const reveal = await page.evaluate(async () => {
        const animation = await new Promise<Animation>(resolve => {
          function find() {
            const match = document.getAnimations().find(a =>
              (a.effect as KeyframeEffect)?.pseudoElement === '::view-transition-new(root)');
            if (match) resolve(match);
            else requestAnimationFrame(find);
          }
          find();
        });
        const effect = animation.effect as KeyframeEffect;
        const [first, last] = effect.getKeyframes();
        await animation.finished;
        return { start: first?.clipPath, end: last?.clipPath, duration: effect.getTiming().duration };
      });
      expect(reveal.duration).toBe(900);
      expect(reveal.start).toBe(`circle(0px at ${await root.getAttribute('data-pointer')})`);
      expect(reveal.end).not.toBe(reveal.start);
      await expect(root).toHaveAttribute('data-reveal-finished', 'true');
      await expect(root).not.toHaveAttribute('data-icon-animated', 'true');
    }
  });

  test('reduced motion applies the theme immediately', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    await page.goto('/#/dashboard');
    await page.evaluate(() => {
      document.startViewTransition = () => {
        document.documentElement.dataset.attempted = 'true';
        throw new Error('Unexpected transition');
      };
    });
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).not.toHaveAttribute('data-attempted', 'true');
  });

  test('UX-14a: choosing Dark touches only the theme field', async ({ page }) => {
    await page.goto('/#/dashboard');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    const stored = JSON.parse((await page.evaluate(() => localStorage.getItem('tally.data')))!);
    expect(stored).toEqual({ ...SEED, theme: 'dark' });
  });

  test('write failure keeps the theme in memory and says it is not saved', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('quota', 'QuotaExceededError');
      };
    });
    await page.goto('/#/dashboard');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('status')).toContainText('could not be saved');
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`axe: no violations in ${theme} theme, both routes`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('tally.data', value), seed(theme));
      for (const hash of ['#/dashboard', '#/history']) {
        await page.goto(`/${hash}`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      }
    });
  }
});

test.describe('storage integration', () => {
  test('opening the app never writes defaults', async ({ page }) => {
    await page.goto('/#/dashboard');
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test('stored data and recovery key are read-only on open; theme saves keep other fields', async ({ page }) => {
    const data = JSON.stringify({ ...SEED, goalMinutes: 480, theme: 'light' });
    await page.addInitScript(
      ([d]) => {
        if (localStorage.getItem('tally.data')) return;
        localStorage.setItem('tally.data', d!);
        localStorage.setItem('tally.recovery', 'raw backup');
        localStorage.setItem('unrelated', 'keep');
      },
      [data],
    );
    await page.goto('/#/dashboard');
    await page.reload();
    expect(await page.evaluate(() => localStorage.getItem('tally.data'))).toBe(data);
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    const after = await page.evaluate(() => ({
      data: JSON.parse(localStorage.getItem('tally.data')!),
      recovery: localStorage.getItem('tally.recovery'),
      other: localStorage.getItem('unrelated'),
    }));
    expect(after).toEqual({ data: { ...SEED, goalMinutes: 480, theme: 'dark' }, recovery: 'raw backup', other: 'keep' });
  });

  test('ST-04: storage read throwing still opens the app with a notice', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new DOMException('denied', 'SecurityError');
      };
    });
    await page.goto('/#/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('could not be loaded');
  });
});

test.describe('error boundary', () => {
  test('ERR-02: normal load produces no browser errors and no crash screen', async ({ page }) => {
    await page.goto('/#/dashboard');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});

test.describe('MOB-07/08 layout', () => {
  test('navbar compacts beyond 40px and expands on return', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/#/dashboard');
    await page.addStyleTag({ content: 'body { min-height: 200vh }' });
    const header = page.getByRole('banner');
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    const expanded = (await header.boundingBox())!;
    await page.evaluate(() => scrollTo(0, 40));
    await expect(header).toHaveAttribute('data-navbar-compact', 'false');
    await page.evaluate(() => scrollTo(0, 41));
    await expect(header).toHaveAttribute('data-navbar-compact', 'true');
    await expect(header).toHaveCSS('border-radius', '16px');
    const compact = (await header.boundingBox())!;
    expect(compact.width).toBeCloseTo(Math.min(width * 0.94, 1120), 0);
    expect(compact.y).toBeCloseTo(10, 0);
    if (width < 768) {
      const dock = (await page.locator('.dock').boundingBox())!;
      expect(dock.y + dock.height).toBeCloseTo(page.viewportSize()!.height, 0);
    }
    await page.evaluate(() => scrollTo(0, 40));
    await expect(header).toHaveCSS('border-radius', '0px');
    expect((await header.boundingBox())!.width).toBeCloseTo(expanded.width, 0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => scrollTo(0, 120));
    await expect(header).toHaveAttribute('data-navbar-compact', 'false');
    await expect(header).toHaveCSS('transition-duration', '0s');
  });

  const tabsPosition = (page: import('@playwright/test').Page) =>
    page.getByRole('banner').evaluate((el) => getComputedStyle(el).position);

  test('MOB-07: tabs stick at top only and never overlap the Add dock', async ({ page }) => {
    await page.goto('/#/dashboard');
    expect(await tabsPosition(page)).toBe('sticky');
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    // Read both boxes in the same animation frame while the header compacts.
    const { tabs, add } = await page.locator('.tabs:visible, .menu-toggle:visible').evaluate(nav => ({
      tabs: nav.getBoundingClientRect().toJSON(),
      add: document.querySelector('.dock button')!.getBoundingClientRect().toJSON(),
    }));
    expect(tabs.y).toBeGreaterThanOrEqual(0);
    // Wide screens share one header row. On phones the dock sits below the tabs.
    const separateRows = tabs.y + tabs.height <= add.y || add.y + add.height <= tabs.y;
    const separateColumns = tabs.x + tabs.width <= add.x || add.x + add.width <= tabs.x;
    expect(separateRows || separateColumns).toBe(true);
  });

  test('MOB-08: short viewport releases sticky tabs; content stays reachable', async ({ page }) => {
    const { width } = page.viewportSize()!;
    await page.setViewportSize({ width, height: 559 });
    await page.goto('/#/dashboard');
    expect(await tabsPosition(page)).not.toBe('sticky');
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    // Last content block, not the page box: the box's bottom padding is the reserve under the dock.
    const last = (await page.locator('main.page > *').last().boundingBox())!;
    const dock = (await page.getByRole('button', { name: 'Add session' }).boundingBox())!;
    if (width < 768) expect(last.y + last.height).toBeLessThanOrEqual(dock.y);
  });

  test('MOB-08: enlarged text releases sticky tabs', async ({ page }) => {
    await page.goto('/#/dashboard');
    await page.addStyleTag({ content: 'html{font-size:24px}' });
    await page.setViewportSize({ ...page.viewportSize()!, height: 641 });
    await expect.poll(() => tabsPosition(page)).not.toBe('sticky');
  });

  test('at least 320 CSS px of content stays unobscured after tabs and dock', async ({ page }) => {
    await page.goto('/#/dashboard');
    const vh = page.viewportSize()!.height;
    const tabs = (await page.getByRole('banner').boundingBox())!;
    const dock = (await page.locator('.dock').boundingBox())!;
    const dockOverlay = dock.y > 100 ? vh - dock.y : 0;
    expect(vh - (tabs.y + tabs.height) - dockOverlay).toBeGreaterThanOrEqual(320 - 1);
  });

  test('no horizontal scroll', async ({ page }) => {
    await page.goto('/#/dashboard');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
