import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

const fixture = '/tests/fixtures/study-return-recap/';

for (const theme of ['light', 'dark'] as const) {
  test(`private recap is explicit, reversible, and local-only in ${theme}`, async ({ page }) => {
    await page.addInitScript(() => {
      const events: string[] = [];
      Object.defineProperty(window, '__recapStorageEvents', { value: events });
      const getItem = Storage.prototype.getItem;
      Storage.prototype.getItem = function get(key) {
        events.push(`get:${key}`);
        return getItem.call(this, key);
      };
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function set(key, value) {
        events.push(`set:${key}`);
        setItem.call(this, key, value);
      };
      const idbOpen = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function open(name, version) {
        events.push(`idb:${name}`);
        return idbOpen.call(this, name, version);
      };
    });
    await page.goto(`${fixture}?theme=${theme}`);
    const section = page.getByRole('region', { name: 'Private study recap' });
    const trigger = section.getByRole('button');
    await expect(trigger).toHaveText('Show private recap');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(section.locator('time')).toHaveCount(0);

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(section.locator('time')).toHaveText('16 December 2026');
    await expect(section).toContainText('3 calendar days with no saved sessions');
    await expect(section.getByRole('link')).toHaveCount(0);

    await page.addStyleTag({ content: 'html { font-size: 200%; } .study-return-recap { font-size: 1rem; }' });
    expect(await section.evaluate(el => getComputedStyle(el).fontSize)).toBe('32px');
    expect(await section.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).include('.study-return-recap').analyze()).violations).toEqual([]);

    await page.keyboard.press('Space');
    await expect(trigger).toHaveText('Show private recap');
    await expect(section.locator('time')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Simulate losing source verification' }).click();
    await expect(section).toContainText('Recap unavailable');
    await expect(section.locator('time')).toHaveCount(0);
    expect(await page.evaluate(() => Reflect.get(window, '__recapStorageEvents'))).toEqual([]);

    await page.reload();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(section.locator('time')).toHaveCount(0);
  });
}

test('verified empty remains distinct from an unverified snapshot', async ({ page }) => {
  await page.goto(`${fixture}?scenario=empty`);
  const section = page.getByRole('region', { name: 'Private study recap' });
  await section.getByRole('button', { name: 'Show private recap' }).click();
  await expect(section).toContainText('No saved sessions dated today or earlier');
  await expect(section).not.toContainText('Recap unavailable');
  await page.getByRole('button', { name: 'Simulate losing source verification' }).click();
  await expect(section).toContainText('Recap unavailable');
  await expect(section).not.toContainText('No saved sessions');
});
