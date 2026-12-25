const { test, expect } = require('./planner');

test.beforeEach(({ planner }) => planner.open());

test('shows one sheet at a time', async ({ planner, page }) => {
  await expect(planner.todoSheet).toBeVisible();
  await expect(planner.scheduleSheet).toBeHidden();

  await page.getByRole('button', { name: 'Schedule', exact: true }).tap();
  await expect(planner.scheduleSheet).toBeVisible();
  await expect(planner.todoSheet).toBeHidden();
  await expect(planner.cursor).toBeInViewport();   // opens at the current time

  await page.getByRole('button', { name: 'To do', exact: true }).tap();
  await expect(planner.todoSheet).toBeVisible();
});

test('a tap adds an event, the buttons resize and delete it', async ({ planner, page }) => {
  await page.getByRole('button', { name: 'Schedule', exact: true }).tap();
  const cursor = await planner.cursor.boundingBox();
  await page.touchscreen.tap(cursor.x + 100, cursor.y + cursor.height / 2);
  await expect(planner.editor.filter({ visible: true })).toBeFocused();
  await planner.keys.type('Lunch');
  await page.getByRole('button', { name: 'Extend' }).tap();
  await expect(planner.editor.filter({ visible: true })).toBeFocused();   // the keyboard stays open
  await planner.keys.press('Enter');
  await expect(planner.event('Lunch')).toContainText('10:15am – 10:45am');

  await planner.event('Lunch').tap({ position: { x: 20, y: 10 } });
  await planner.keys.type('!');
  await planner.keys.press('Enter');
  await expect(planner.event('Lunch!')).toHaveCount(1);

  await page.getByRole('button', { name: 'Delete event' }).tap();
  await expect(planner.events).toHaveCount(0);
});

test('Export and Print are in the menu', async ({ planner, page }) => {
  const menu = page.getByRole('button', { name: 'Menu' });
  await expect(planner.printButton).toBeHidden();
  await menu.tap();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(planner.printButton).toBeVisible();
  await expect(planner.exportButton).toBeVisible();

  await planner.todos.first().tap();
  await expect(planner.printButton).toBeHidden();
  await menu.tap();
  await menu.tap();
  await expect(planner.printButton).toBeHidden();
});
