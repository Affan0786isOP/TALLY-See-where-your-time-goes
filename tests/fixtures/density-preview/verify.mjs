/* global process, document, window, getComputedStyle, Node, HTMLElement, Event, scrollTo, requestAnimationFrame, console -- Node runner and Playwright page callbacks */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const origin = process.env.DENSITY_ORIGIN ?? 'http://127.0.0.1:4243';
const executablePath = process.env.PW_CHROME_PATH || undefined;
const browser = await chromium.launch({ executablePath });
const results = [];

function measure() {
  const root = document.documentElement;
  const round = number => Math.round(number * 100) / 100;
  const visible = element => {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden';
  };
  const box = element => {
    const rect = element?.getBoundingClientRect();
    return rect ? [round(rect.width), round(rect.height)] : null;
  };
  const type = element => {
    const css = getComputedStyle(element);
    return [css.fontSize, css.lineHeight, css.fontWeight, css.letterSpacing];
  };
  const typography = [...document.querySelectorAll('main *')].filter(element => visible(element)
    && [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
    && !element.closest('[aria-hidden="true"]'))
    .map(element => [element.tagName, ...type(element)]);
  const targets = [...document.querySelectorAll('button, summary, a.text-button, .density-fixture-picker label')]
    .filter(visible).map(element => {
      const css = getComputedStyle(element);
      return {
        label: element.getAttribute('aria-label') ?? element.textContent.trim().replace(/\s+/g, ' '),
        size: box(element), padding: [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft],
      };
    });
  const pageStyle = getComputedStyle(document.querySelector('.page'));
  const gaps = Object.fromEntries([...document.querySelectorAll('.dashboard > section, .dashboard > .revision')]
    .map(element => [element.className || element.getAttribute('aria-labelledby'), getComputedStyle(element).marginBlockStart]));
  return {
    typography, targets, gaps,
    dashboardHeight: box(document.querySelector('.dashboard'))[1],
    header: box(document.querySelector('header')),
    dock: box(document.querySelector('.dock')),
    pagePadding: [pageStyle.paddingTop, pageStyle.paddingRight, pageStyle.paddingBottom, pageStyle.paddingLeft],
    minTarget: Math.min(...targets.flatMap(target => target.size)),
    overflow: Math.max(0, root.scrollWidth - root.clientWidth),
    weekText: type(document.querySelector('#week-title'))[0],
  };
}

const cases = [320, 1280].flatMap(width => ['light', 'dark'].flatMap(theme => [100, 200].map(scale => ({
  width, theme, scale, motion: 'reduce',
}))));
cases.push({ width: 320, theme: 'light', scale: 100, motion: 'no-preference' });
cases.push({ width: 1280, theme: 'dark', scale: 100, motion: 'no-preference' });

try {
  for (const { width, theme, scale, motion } of cases) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: width === 320,
      hasTouch: width === 320,
      colorScheme: theme,
      reducedMotion: motion,
    });
    await context.addInitScript(() => {
      const calls = [];
      Object.defineProperty(window, '__densityForbiddenPersistenceCalls', { value: calls });
      for (const api of ['localStorage', 'sessionStorage', 'indexedDB']) {
        Object.defineProperty(window, api, {
          configurable: true,
          get() {
            calls.push(api);
            throw new Error('A layout fixture must not access ' + api);
          },
        });
      }
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${origin}/tests/fixtures/density-preview/index.html?theme=${theme}`);
    await page.getByRole('heading', { name: 'Dashboard', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    const initial = await page.evaluate(measure);
    if (scale === 200) {
      await page.evaluate(() => {
        const nodes = [document.documentElement, document.body, ...document.querySelectorAll('body *')];
        // Capture first: changing one ancestor must not double a descendant twice.
        const types = nodes.filter(node => node instanceof HTMLElement).map(node => {
          const css = getComputedStyle(node);
          return [node, parseFloat(css.fontSize), parseFloat(css.lineHeight)];
        });
        for (const [node, font, line] of types) {
          node.style.fontSize = font * 2 + 'px';
          if (Number.isFinite(line)) node.style.lineHeight = line * 2 + 'px';
        }
        window.dispatchEvent(new Event('resize'));
      });
    }

    const comfortable = page.getByRole('radio', { name: 'Comfortable' });
    const compact = page.getByRole('radio', { name: 'Compact' });
    assert.ok(await comfortable.isChecked());
    await comfortable.focus();
    const initialNodes = await page.evaluate(measure);
    assert.equal(parseFloat(initialNodes.weekText), parseFloat(initial.weekText) * (scale / 100));
    await page.keyboard.press('ArrowRight');
    assert.ok(await compact.isChecked());
    assert.ok(await compact.evaluate(input => input === document.activeElement));
    await page.keyboard.press('Tab');
    assert.ok(await page.getByRole('button', { name: 'Edit goal' }).evaluate(input => input === document.activeElement));
    await page.keyboard.press('Shift+Tab');
    assert.ok(await compact.evaluate(input => input === document.activeElement));
    await page.evaluate(() => {
      scrollTo(0, 0);
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const compactNodes = await page.evaluate(measure);
    const { violations } = await new AxeBuilder({ page }).analyze();
    assert.deepEqual(violations.map(violation => violation.id), []);
    assert.deepEqual(compactNodes.typography, initialNodes.typography, 'typography must not change with density');
    assert.deepEqual(compactNodes.targets, initialNodes.targets, 'target geometry and padding must not change with density');
    assert.ok(initialNodes.minTarget >= 44, `minimum baseline target ${initialNodes.minTarget}`);
    assert.deepEqual(compactNodes.header, initialNodes.header, 'header dimensions must not change');
    assert.deepEqual(compactNodes.dock, initialNodes.dock, 'dock dimensions must not change');
    assert.deepEqual(compactNodes.pagePadding, initialNodes.pagePadding, 'page/safe-area padding must not change');
    assert.equal(compactNodes.overflow, initialNodes.overflow, 'compact must not introduce horizontal overflow');
    assert.equal(compactNodes.gaps['goal-card'], initialNodes.gaps['goal-card'], 'first card gap must not change');
    assert.ok(initialNodes.dashboardHeight > compactNodes.dashboardHeight, 'expected a measurable vertical saving');
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    assert.deepEqual(await page.evaluate(() => window.__densityForbiddenPersistenceCalls), []);
    assert.deepEqual(errors, []);
    if (motion === 'reduce') {
      const activated = await page.evaluate(() => document.querySelector('.density-fixture').getAnimations({ subtree: true }).length);
      assert.equal(activated, 0);
    }
    results.push({
      width, theme, scale, motion,
      comfortablePx: initialNodes.dashboardHeight, compactPx: compactNodes.dashboardHeight,
      savedPx: +(initialNodes.dashboardHeight - compactNodes.dashboardHeight).toFixed(2),
      minTargetPx: initialNodes.minTarget, typographyCompared: initialNodes.typography.length,
      targetCount: initialNodes.targets.length,
      horizontalOverflowPx: compactNodes.overflow,
      comfortableGaps: initialNodes.gaps, compactGaps: compactNodes.gaps,
    });
    await context.close();
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
