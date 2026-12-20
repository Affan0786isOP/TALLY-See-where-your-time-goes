import type { Page } from '@playwright/test';

export async function openData(page: Page) {
  const panel = page.locator('.data-controls > details');
  if (await panel.getAttribute('open') === null) await panel.locator('summary').click();
}
