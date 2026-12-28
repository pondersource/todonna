const { test, expect } = require('@playwright/test');

test('adds, persists, completes, and restores a todo', async ({ page }) => {
  await page.goto('./');
  await page.getByPlaceholder('New item').fill('Ponder Source test');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByPlaceholder('New item')).toHaveValue('');
  await page.reload();
  const row = page.locator('#todo-list tr').filter({ hasText: 'Ponder Source test' });
  await expect(row).toBeVisible();
  await row.getByTitle('Change todo item state').click();
  await page.locator('#week-tab').click();
  const done = page.locator('#done-list tr').filter({ hasText: 'Ponder Source test' });
  await expect(done).toBeVisible();
  await done.getByTitle('Remove done item').click();
  await expect(done).toHaveCount(0);
  await page.locator('.undo-delete .undo').click();
  await expect(done).toBeVisible();
});

test('install button explains manual installation when no prompt is available', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('./');
  await page.locator('a#settings').click();
  await page.locator('#install-button').click();
  await expect(page.locator('#update-messages')).toContainText('browser menu');
  expect(errors).toEqual([]);
});

test('loads the list without errors while it is still connecting', async ({ page }) => {
  const errors = [];
  page.on('console', message => { if (/TypeError/.test(message.text())) errors.push(message.text()); });
  await page.route(/\.well-known\/webfinger/, route => route.abort());
  const connecting = page.waitForRequest(/\.well-known\/webfinger/);
  await page.goto('./#remotestorage=someone@storage.example');
  await connecting;
  await page.getByPlaceholder('New item').fill('Made while connecting');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('#todo-list tr').filter({ hasText: 'Made while connecting' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('offers Atomic app-key setup', async ({ page, request }) => {
  await page.goto('./');
  await page.locator('a#settings').click();
  await page.getByRole('button', { name: 'Atomic', exact: true }).click();
  await expect(page.getByLabel('Atomic server URL')).toHaveValue('https://atomic.place');
  await expect(page.getByLabel('Atomic drive DID or link')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create app key' })).toBeVisible();
  if (process.env.TODONNA_URL) expect((await request.get('atomic-sdk/index.mjs')).ok()).toBe(true);
});
