import { test, expect } from './planner.js';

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

test('the header stays at the top and the switch at the bottom', async ({ planner, page }) => {
  const todo = page.getByRole('button', { name: 'To do', exact: true });
  const schedule = page.getByRole('button', { name: 'Schedule', exact: true });
  const screen = page.viewportSize().height;
  const expectSwitchAtBottom = async () => {
    for (const button of [todo, schedule]) {
      await expect(button).toBeInViewport({ ratio: 1 });
      expect((await button.boundingBox()).y).toBeGreaterThan(screen - 80);
    }
  };
  const header = [page.getByRole('img', { name: 'QPlan' }), page.getByRole('button', { name: 'Menu' }), planner.previousDay, planner.date, planner.nextDay];
  const headerPlaces = () => Promise.all(header.map((item) => item.boundingBox()));
  await expectSwitchAtBottom();
  const places = await headerPlaces();

  await schedule.tap();   // scrolls down to the current time
  await expect(planner.cursor).toBeInViewport();
  await expectSwitchAtBottom();
  for (const item of header) await expect(item).toBeInViewport({ ratio: 1 });
  expect(await headerPlaces()).toEqual(places);   // not a pixel of movement

  await todo.tap();
  expect(await headerPlaces()).toEqual(places);
  await schedule.tap();

  await planner.nextDay.tap();
  await expect(planner.date).toContainText('12 March');
  await planner.date.tap();
  await expect(planner.picker).toBeInViewport({ ratio: 1 });
  await planner.picker.getByRole('button', { name: /11 March/ }).tap();
  await expect(planner.date).toContainText('11 March');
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
