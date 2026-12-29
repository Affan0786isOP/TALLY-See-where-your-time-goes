
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const { chromium } = createRequire(import.meta.url)('playwright');
const refs = new URL('../references/', import.meta.url);

function snippet(file, language, section = '') {
  const text = readFileSync(new URL(file, refs), 'utf8');
  const start = section ? text.indexOf('## ' + section) : 0;
  assert.ok(start >= 0, section);
  const block = text.slice(start).match(new RegExp('^' + '\\x60{3}' + language + '\\r?\\n([\\s\\S]*?)^\\x60{3}$', 'm'));
  assert.ok(block, file + ' ' + section);
  return block[1];
}

test('decorative stagger and visible-first reveal settle visibly with and without JavaScript', async () => {
  const css = snippet('recipes-web.md', 'css', 'Stagger a group entrance');
  const reveal = readFileSync(new URL('../../scroll-animations/references/patterns/reveals.md', import.meta.url), 'utf8')
    .match(/^\x60{3}js\r?\n([\s\S]*?)^\x60{3}$/m)[1];
  const browser = await chromium.launch();
  try {
    for (const javaScriptEnabled of [true, false]) {
      for (const reducedMotion of ['reduce', 'no-preference']) {
        const page = await browser.newPage({ javaScriptEnabled, reducedMotion });
        try {
          await page.setContent(
            '<style>' + css + '</style><div><span class="item">a</span><span class="item">b</span>'
            + '<span class="item">c</span><span class="item">d</span></div><div data-reveal>Visible text</div>'
            + '<script>' + reveal + '\nenhanceReveals(document);</script>'
          );
          const items = page.locator('.item, [data-reveal]');
          await items.evaluateAll(elements => Promise.all(elements.flatMap(element =>
            element.getAnimations().map(animation => animation.finished)
          )));
          for (const item of await items.all()) {
            assert.equal(await item.evaluate(element => getComputedStyle(element).opacity), '1');
          }
          if (reducedMotion === 'reduce') {
            assert.equal(await page.locator('.item').first().evaluate(el => getComputedStyle(el).animationName), 'none');
          }
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
});

test('platform motion preserves the resting view with and without native support', async () => {
  const css = snippet('platform-motion.md', 'css');
  const changeView = snippet('platform-motion.md', 'js');
  const browser = await chromium.launch();
  try {
    for (const fallback of ['native', 'unsupported', 'reduced', 'no-script']) {
      const page = await browser.newPage({
        javaScriptEnabled: fallback !== 'no-script',
        reducedMotion: fallback === 'reduced' ? 'reduce' : 'no-preference',
      });
      try {
        const style = fallback === 'unsupported'
          ? css.replace('animation-timeline: view())', 'unsupported-property: view())')
          : css;
        await page.setContent('<style>' + style + '</style><p class="scroll-accent">Accent</p><main>Initial view</main>');
        assert.equal(await page.locator('main').textContent(), 'Initial view');
        assert.equal(await page.locator('.scroll-accent').evaluate(el => getComputedStyle(el).opacity), '1');
        if (fallback === 'no-script') continue;
        const usesTransition = await page.evaluate(async ({ changeView, fallback }) => {
          if (fallback === 'unsupported') document.startViewTransition = undefined;
          const start = document.startViewTransition;
          let called = false;
          if (start) document.startViewTransition = (render) => {
            called = true;
            return start.call(document, render);
          };
          const update = new Function(changeView + '\nreturn changeView')();
          await update(() => { document.querySelector('main').textContent = 'Updated view'; });
          return called;
        }, { changeView, fallback });
        assert.equal(usesTransition, fallback === 'native');
        assert.equal(await page.locator('main').textContent(), 'Updated view');
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});
