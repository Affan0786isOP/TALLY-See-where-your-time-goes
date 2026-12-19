/* global process, document, window, getComputedStyle, Node, HTMLElement, Event, console -- runner and page callbacks */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { appearanceFrom } from './appearance.mjs';

const defaults = { theme: 'system', density: 'standard' };
for (const input of [undefined, null, 'future', [], {}, { theme: 'sepia', density: 'packed' }]) {
  assert.deepEqual(appearanceFrom(input), defaults);
}
assert.deepEqual(appearanceFrom({ theme: 'dark' }), { theme: 'dark', density: 'standard' });
assert.deepEqual(appearanceFrom({ theme: 'light', density: 'compact', sessions: ['excluded'] }), {
  theme: 'light', density: 'compact',
});
assert.deepEqual(appearanceFrom({ density: 'compact', theme: false }), { theme: 'system', density: 'compact' });

const origin = process.env.APPEARANCE_ORIGIN ?? 'http://127.0.0.1:4251';
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME_PATH || undefined });
const cases = [
  { width: 320, colorScheme: 'light', forcedColors: 'none', scale: 100 },
  { width: 320, colorScheme: 'dark', forcedColors: 'active', scale: 200 },
  { width: 1280, colorScheme: 'light', forcedColors: 'active', scale: 100 },
  { width: 1280, colorScheme: 'dark', forcedColors: 'none', scale: 200 },
];

const focused = async locator => locator.evaluate(el => el === document.activeElement);
const measure = () => {
  const dashboard = document.querySelector('.dashboard');
  const root = document.documentElement;
  const inside = [...dashboard.querySelectorAll('*')].filter(element => element.getClientRects().length > 0
    && !element.closest('[aria-hidden="true"]')
    && [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()));
  const typography = inside.map(element => [element.tagName, getComputedStyle(element).fontSize, getComputedStyle(element).lineHeight]);
  const box = element => { const rect = element.getBoundingClientRect(); return [rect.width, rect.height]; };
  const targets = [...document.querySelectorAll('.appearance-preview label, .appearance-preview button, .dashboard button, .dashboard summary, .dock button')]
    .filter(element => element.getClientRects().length > 0).map(box);
  return {
    typography, targets, dashboardHeight: box(dashboard)[1],
    content: dashboard.textContent.replace(/\s+/g, ' ').trim(),
    overflow: Math.max(0, root.scrollWidth - root.clientWidth),
    firstGap: getComputedStyle(dashboard.querySelector('.goal-card')).marginBlockStart,
    animations: dashboard.getAnimations({ subtree: true }).length,
  };
};
const report = [];
try {
  for (const config of cases) {
    const { width, colorScheme, forcedColors, scale } = config;
    const context = await browser.newContext({
      viewport: { width, height: 720 }, colorScheme, forcedColors, reducedMotion: 'reduce', hasTouch: width === 320,
    });
    try {
      await context.addInitScript(() => {
        const calls = [];
        Object.defineProperty(window, '__appearanceStoreCalls', { value: calls });
        for (const api of ['localStorage', 'sessionStorage', 'indexedDB']) {
          Object.defineProperty(window, api, { get() { calls.push(api); throw new Error('Fixture touched ' + api); } });
        }
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(origin + '/tests/fixtures/appearance-preview/index.html');
      const region = page.getByRole('region', { name: 'Appearance preview' });
      const theme = region.getByRole('group', { name: 'Theme' });
      const spacing = region.getByRole('group', { name: 'Dashboard spacing' });
      const system = theme.getByRole('radio', { name: 'System' });
      const standard = spacing.getByRole('radio', { name: 'Standard' });
      const compact = spacing.getByRole('radio', { name: 'Compact' });
      const reset = region.getByRole('button', { name: 'Reset appearance' });
      const html = page.locator('html');
      await region.waitFor();
      assert.ok(await system.isChecked());
      assert.ok(await standard.isChecked());
      assert.equal(await html.getAttribute('data-theme'), colorScheme);
      await page.evaluate(() => document.fonts.ready);
      const beforeScaling = await page.evaluate(measure);
      if (scale === 200) await page.evaluate(() => {
        const types = [...document.querySelectorAll('html, body, body *')].filter(node => node instanceof HTMLElement)
          .map(node => { const css = getComputedStyle(node); return [node, parseFloat(css.fontSize), parseFloat(css.lineHeight)]; });
        for (const [node, font, line] of types) {
          node.style.fontSize = font * 2 + 'px';
          if (Number.isFinite(line)) node.style.lineHeight = line * 2 + 'px';
        }
        window.dispatchEvent(new Event('resize'));
      });
      const baseline = await page.evaluate(measure);
      assert.equal(parseFloat(baseline.typography[0][1]), parseFloat(beforeScaling.typography[0][1]) * scale / 100);
      await standard.focus();
      await page.keyboard.press('ArrowRight');
      assert.ok(await compact.isChecked());
      assert.ok(await focused(compact));
      const focusStyle = await compact.evaluate(el => {
        const css = getComputedStyle(el.closest('label'));
        return [css.outlineStyle, parseFloat(css.outlineWidth)];
      });
      assert.equal(focusStyle[0], 'solid');
      assert.ok(focusStyle[1] >= 2);
      const packed = await page.evaluate(measure);
      assert.equal(packed.overflow, 0);
      assert.deepEqual(packed.typography, baseline.typography);
      assert.deepEqual(packed.targets, baseline.targets);
      assert.ok(Math.min(...packed.targets.flat()) >= 44);
      assert.equal(packed.firstGap, baseline.firstGap);
      assert.ok(packed.dashboardHeight < baseline.dashboardHeight);
      assert.equal(packed.animations, 0);
      const { violations } = await new AxeBuilder({ page }).include('.appearance-preview').analyze();
      assert.deepEqual(violations.map(violation => [violation.id, violation.nodes.map(node => [node.target, node.failureSummary])]), [], JSON.stringify(config));
      const override = colorScheme === 'dark' ? 'light' : 'dark';
      await theme.getByRole('radio', { name: override }).check();
      assert.equal(await html.getAttribute('data-theme'), override);
      await reset.press('Enter');
      assert.ok(await focused(reset));
      assert.ok(await system.isChecked());
      assert.ok(await standard.isChecked());
      assert.equal(await html.getAttribute('data-theme'), colorScheme);
      assert.equal((await page.evaluate(measure)).content, baseline.content);
      assert.equal(await page.evaluate('matchMedia("(forced-colors: active)").matches'), forcedColors === 'active');
      await page.emulateMedia({ colorScheme: override, forcedColors, reducedMotion: 'reduce' });
      await page.waitForFunction(scheme => document.documentElement.dataset.theme === scheme, override);
      await compact.check();
      await page.reload();
      await region.waitFor();
      assert.ok(await standard.isChecked(), 'fixture must not persist spacing on reload');
      assert.ok(await system.isChecked(), 'fixture must not persist palette on reload');
      assert.deepEqual(await page.evaluate(() => window.__appearanceStoreCalls), []);
      assert.deepEqual(errors, []);
      report.push({ ...config, gapSaved: +(baseline.dashboardHeight - packed.dashboardHeight).toFixed(2), targets: packed.targets.length, axe: 'pass' });
    } finally { await context.close(); }
  }
  console.log(JSON.stringify({ normalization: 9, cases: report }, null, 2));
} finally {
  await browser.close();
}
