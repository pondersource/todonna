// The app on the stand-in for rs.js, so without a storage server. sync.spec.cjs uses the real one.
const { test: base, expect } = require('@playwright/test');
const { fixtures } = require('./rs-stub/playwright.cjs');

const test = base.extend(fixtures);
test.use({ rsScript: '**/vendor/remotestorage.js', serviceWorkers: 'block' });

const row = (page, list, text) => page.locator(`#${list}-list tr`).filter({ hasText: text });

async function add(page, text) {
  await page.getByPlaceholder('New item').fill(text);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(row(page, 'todo', text)).toBeVisible();
}

const saved = storage => storage.paths('/todonna/').map(path => storage.json(path)).filter(item => item.todo_item_text);

test('a todo reaches the storage, and its state follows', async ({ page, storage }) => {
  await page.goto('./');
  await add(page, 'Buy bread');
  await expect.poll(() => saved(storage)).toEqual([expect.objectContaining({ todo_item_text: 'Buy bread', todo_item_status: 'todo' })]);

  await row(page, 'todo', 'Buy bread').getByTitle('Change todo item state').click();
  await expect.poll(() => saved(storage).map(item => item.todo_item_status)).toEqual(['done']);

  await page.locator('#week-tab').click();
  await row(page, 'done', 'Buy bread').getByTitle('Remove done item').click();
  await expect.poll(() => saved(storage)).toEqual([]);
});

test('todos appear on another device, and changes there come back', async ({ page, newDevice }) => {
  await page.goto('./');
  await add(page, 'Water the plants');
  const other = await newDevice();
  await other.goto('./');
  await expect(row(other, 'todo', 'Water the plants')).toHaveCount(1);
  await row(other, 'todo', 'Water the plants').getByTitle('Change todo item state').click();
  await expect(row(page, 'done', 'Water the plants')).toHaveCount(1);
  await expect(row(page, 'todo', 'Water the plants')).toHaveCount(0);
});

test('todos made offline are saved when the connection is back', async ({ page, storage }) => {
  await page.goto('./');
  storage.offline = true;
  await add(page, 'Made on the train');
  await page.reload();
  await expect(row(page, 'todo', 'Made on the train')).toHaveCount(1);
  expect(saved(storage)).toEqual([]);
  storage.offline = false;
  await storage.notify();
  expect(saved(storage).map(item => item.todo_item_text)).toEqual(['Made on the train']);
});

test.describe('without a connection', () => {
  test.use({ connected: false });

  test('todos made before connecting are sent to the storage', async ({ page, storage }) => {
    await page.goto('./');
    await add(page, 'Made before connecting');
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await page.getByRole('button', { name: 'RemoteStorage', exact: true }).click();
    await page.getByPlaceholder('user@provider.com').fill(storage.userAddress);
    await page.getByRole('button', { name: 'Connect', exact: true }).click();
    await expect(page.locator('.rs-widget')).toHaveClass(/rs-state-connected/);
    await expect.poll(() => saved(storage).map(item => item.todo_item_text)).toEqual(['Made before connecting']);
  });
});
