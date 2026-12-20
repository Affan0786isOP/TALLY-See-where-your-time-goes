import { expect, followTab, test } from './fixtures';
import { selectSample } from './profileCrashFixture';

test('selected profile stays usable offline across core navigation and saves to History', async ({ page }) => {
  await selectSample(page);
  const networkAttempts: string[] = [];
  page.on('request', request => {
    if (/^https?:/i.test(request.url())) networkAttempts.push(request.url());
  });
  page.on('websocket', socket => networkAttempts.push(socket.url()));
  await page.context().setOffline(true);

  for (const tab of ['Dashboard', 'History', 'Study tools', 'Focus']) {
    await followTab(page, tab);
    await expect(page.getByRole('main')).toBeVisible();
  }

  await followTab(page, 'History');
  await page.getByRole('button', { name: 'Add session', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add session' });
  await dialog.getByLabel('Subject', { exact: true }).fill('Fictional Offline Astronomy');
  await dialog.getByLabel('Minutes studied').fill('25');
  await dialog.getByRole('radio', { name: '4', exact: true }).press('Space');
  await dialog.getByRole('button', { name: 'Save session', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: 'Fictional Offline Astronomy' })).toBeVisible();
  expect(networkAttempts).toEqual([]);
});
