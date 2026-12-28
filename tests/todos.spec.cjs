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

const notice = page => page.locator('#conflict-notices .notification');

/** Changes the saved item as another device does, while this one is offline, and then connects again. */
async function changeElsewhere(storage, changes) {
  const [path] = storage.paths('/todonna/');
  const doc = changes && { ...storage.json(path), ...changes };
  await (doc ? storage.write(path, doc) : storage.remove(path));
  storage.offline = false;
  await storage.notify();
}

test('a todo that also changed elsewhere shows that version, and mine can be put back', async ({ page, storage }) => {
  await page.goto('./');
  await add(page, 'Buy bread');
  await expect.poll(() => saved(storage)).toHaveLength(1);
  storage.offline = true;
  await row(page, 'todo', 'Buy bread').getByTitle('Change todo item state').click();
  await expect(row(page, 'done', 'Buy bread')).toHaveCount(1);
  await changeElsewhere(storage, { todo_item_text: 'Buy brown bread' });

  await expect(row(page, 'todo', 'Buy brown bread')).toBeVisible();
  await expect(page.locator('.item-row')).toHaveCount(1);
  await expect(notice(page)).toContainText('"Buy bread" was also changed on another device. That version is shown now.');
  expect(saved(storage)).toEqual([expect.objectContaining({ todo_item_text: 'Buy brown bread', todo_item_status: 'todo' })]);

  await page.getByRole('button', { name: 'Use my version' }).click();
  await expect(notice(page)).toHaveCount(0);
  await expect(row(page, 'done', 'Buy bread')).toHaveCount(1);
  await expect(page.locator('.item-row')).toHaveCount(1);
  await expect.poll(() => saved(storage)).toEqual([expect.objectContaining({ todo_item_text: 'Buy bread', todo_item_status: 'done' })]);
});

test('a todo that was removed elsewhere disappears, and can be put back', async ({ page, storage }) => {
  await page.goto('./');
  await add(page, 'Call grandma');
  await expect.poll(() => saved(storage)).toHaveLength(1);
  storage.offline = true;
  await row(page, 'todo', 'Call grandma').getByTitle('Change todo item state').click();
  await expect(row(page, 'done', 'Call grandma')).toHaveCount(1);
  await changeElsewhere(storage, null);

  await expect(notice(page)).toContainText('"Call grandma" was removed on another device');
  await expect(page.locator('.item-row')).toHaveCount(0);
  await page.getByRole('button', { name: 'Use my version' }).click();
  await expect(row(page, 'done', 'Call grandma')).toHaveCount(1);
  await expect.poll(() => saved(storage)).toHaveLength(1);
});

test('a todo that was removed here comes back when it changed elsewhere', async ({ page, storage }) => {
  await page.goto('./');
  await add(page, 'Feed the cat');
  await expect.poll(() => saved(storage)).toHaveLength(1);
  storage.offline = true;
  await row(page, 'todo', 'Feed the cat').getByTitle('Remove todo item').click();
  await expect(page.locator('.undo-delete')).toBeVisible();
  await expect(page.locator('.item-row')).toHaveCount(0);
  await changeElsewhere(storage, { todo_item_status: 'done' });

  await expect(notice(page)).toContainText('You removed "Feed the cat", but it was changed on another device.');
  await expect(row(page, 'done', 'Feed the cat')).toHaveCount(1);
  // Undo would put the old version over the new one.
  await expect(page.locator('.undo-delete')).toBeHidden();
  await page.getByRole('button', { name: 'Use my version' }).click();
  await expect(page.locator('.item-row')).toHaveCount(0);
  await expect.poll(() => saved(storage)).toEqual([]);
});

test('the same change on both devices needs no notice', async ({ page, storage }) => {
  await page.goto('./');
  await add(page, 'Post the letter');
  await expect.poll(() => saved(storage)).toHaveLength(1);
  storage.offline = true;
  await row(page, 'todo', 'Post the letter').getByTitle('Change todo item state').click();
  await expect(row(page, 'done', 'Post the letter')).toHaveCount(1);
  await changeElsewhere(storage, { todo_item_status: 'done' });
  await expect(row(page, 'done', 'Post the letter')).toHaveCount(1);
  await expect(notice(page)).toHaveCount(0);
});

test('a notice goes away when the todo is changed again or the notice is closed', async ({ page, storage }) => {
  await page.goto('./');
  await add(page, 'Fix the bike');
  await expect.poll(() => saved(storage)).toHaveLength(1);
  for (const close of [
    () => notice(page).getByRole('button', { name: 'Close' }).click(),
    () => row(page, 'todo', 'the bike').getByTitle('Change todo item state').click(),
  ]) {
    storage.offline = true;
    await row(page, 'todo', 'the bike').getByTitle('Change todo item state').click();
    await expect(row(page, 'done', 'the bike')).toHaveCount(1);
    await changeElsewhere(storage, { todo_item_text: 'Clean the bike', todo_item_status: 'todo' });
    await expect(notice(page)).toHaveCount(1);
    await expect(row(page, 'todo', 'Clean the bike')).toBeVisible();
    await close();
    await expect(notice(page)).toHaveCount(0);
  }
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
