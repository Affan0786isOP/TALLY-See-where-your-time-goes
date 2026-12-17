import { expect, test } from './fixtures';

test('DM Sans keeps changing numbers aligned at every UI weight', async ({ page }) => {
  await page.goto('/');
  const samples = await page.evaluate(async () => {
    const probe = document.createElement('span');
    probe.style.cssText = 'position:fixed;left:0;top:0;white-space:nowrap;font-size:40px';
    document.body.append(probe);
    const width = (text: string) => {
      probe.textContent = text;
      return probe.getBoundingClientRect().width;
    };
    const results = [];
    for (const weight of [400, 500, 600, 700]) {
      probe.style.fontWeight = String(weight);
      const faces = await document.fonts.load(weight + ' 40px "DM Sans"', '0123456789:');
      probe.style.fontVariantNumeric = 'normal';
      const proportional = [width('1'), width('8')];
      probe.style.fontVariantNumeric = '';
      results.push({
        weight, loaded: faces.length, proportional,
        variant: getComputedStyle(probe).fontVariantNumeric,
        digits: [...'0123456789'].map(width),
        times: [width('11:11'), width('08:08')],
      });
    }
    probe.remove();
    return results;
  });
  for (const sample of samples) {
    expect(sample.loaded).toBeGreaterThan(0);
    expect(sample.variant).toBe('tabular-nums');
    expect(new Set(sample.proportional).size).toBe(2);
    expect(new Set(sample.digits).size, 'digit widths at ' + sample.weight).toBe(1);
    expect(sample.times[0]).toBe(sample.times[1]);
  }
});
