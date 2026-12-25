const { test, expect, TODAY } = require('./planner');

const TOMORROW = '2026-03-12';
const emptyTodos = (n) => Array.from({ length: n }, () => ({ text: '', done: false }));

// A day exactly as QPlan has always saved it. People have these in their browsers: if this
// needs to change, old days need a migration.
const SAVED_DAY = {
  todos: [{ text: 'Ship it', done: true }, { text: 'Rest', done: false }, ...emptyTodos(3)],
  events: [
    { id: 1, start: 36, end: 40, name: 'Gym', tone: 'sage' },
    { id: 3, start: 92, end: 96, name: 'Read', tone: 'sky' },
  ],
};

test('a reload brings everything back', async ({ planner, page }) => {
  await planner.open();
  await planner.add(9, 'Gym');
  await planner.todos.first().fill('Ship it');
  await page.reload();
  await expect(planner.event('Gym')).toContainText('9am – 9:15am');
  await expect(planner.todos.first()).toHaveValue('Ship it');
});

test('a day is saved in the agreed format', async ({ planner }) => {
  await planner.open();
  await planner.add(9, 'Gym');
  await planner.todos.first().fill('Ship it');
  const day = await planner.storedDay();
  expect(day).toEqual({
    todos: [{ text: 'Ship it', done: false }, ...emptyTodos(4)],
    events: [{ id: 1, start: 36, end: 37, name: 'Gym', tone: expect.stringMatching(/^(peach|sage|rose|sky)$/) }],
  });
});

test('a day saved earlier opens unchanged, and new events get a free id', async ({ planner }) => {
  await planner.open({ [`qplan:day:${TODAY}`]: SAVED_DAY, 'qplan:settings': { timeFormat: '24h' } });
  await expect(planner.event('Gym')).toContainText('09:00 – 10:00');
  await expect(planner.event('Read')).toContainText('23:00 – 00:00');
  await expect(planner.ticks.nth(0)).toBeChecked();
  await expect(planner.todos.nth(1)).toHaveValue('Rest');
  expect(await planner.storedDay()).toEqual(SAVED_DAY);
  expect(await planner.stored('qplan:sync')).toBeNull();   // just opening a day isn't a change

  await planner.add(7, 'New');
  expect((await planner.storedDay()).events.at(-1)).toMatchObject({ id: 4, name: 'New' });
});

test('days from before the rename to QPlan still load', async ({ planner, page }) => {
  await planner.open({ [`quickplanner:day:${TODAY}`]: SAVED_DAY, 'quickplanner:settings': { timeFormat: '24h' } });
  await expect(planner.event('Gym')).toContainText('09:00 – 10:00');
  expect(await planner.storedDay()).toEqual(SAVED_DAY);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('quickplanner:')))).toEqual([]);
});

test('empty days are not stored', async ({ planner }) => {
  await planner.open();
  await planner.todos.first().fill('x');
  expect(await planner.storedDay()).not.toBeNull();
  await planner.todos.first().fill('');
  expect(await planner.storedDay()).toBeNull();
});

test('every edited day is marked for syncing', async ({ planner }) => {
  await planner.open();
  await planner.add(9, 'Gym');
  const sync = await planner.stored('qplan:sync');
  expect(Object.keys(sync.days)).toEqual([TODAY]);
  expect(sync.days[TODAY]).toEqual({ t: expect.any(Number), dirty: true });
});

test('the arrows change the day, and each day keeps its own plan', async ({ planner }) => {
  await planner.open();
  await expect(planner.date).toHaveText(/Wednesday.? 11 March 2026/);
  await planner.add(9, 'Today event');
  await planner.nextDay.click();
  await expect(planner.date).toHaveText(/Thursday.? 12 March 2026/);
  await expect(planner.events).toHaveCount(0);
  await expect(planner.nowLine).toBeHidden();
  await planner.expectCursorAt('06:00');

  await planner.schedule.focus();   // the arrow button still has the focus
  await planner.add(9, 'Tomorrow event');
  expect((await planner.storedDay(TOMORROW)).events[0].name).toBe('Tomorrow event');
  await planner.previousDay.click();
  await expect(planner.event('Today event')).toHaveCount(1);
  await expect(planner.events).toHaveCount(1);
  await planner.expectCursorAt('10:15');
});

test('changing the day while typing keeps the event', async ({ planner }) => {
  await planner.open();
  await planner.jumpTo(9);
  await planner.keys.type('Gym');
  await planner.nextDay.click();
  await expect(planner.events).toHaveCount(0);
  await planner.previousDay.click();
  await expect(planner.event('Gym')).toHaveCount(1);
});

test('the schedule opens at 6:00', async ({ planner }) => {
  await planner.open();
  await planner.nextDay.click();
  await expect(planner.hourLabels.nth(6)).toBeInViewport();
  await expect(planner.hourLabels.nth(5)).not.toBeInViewport();
});

test('the date opens a calendar that marks today and planned days', async ({ planner }) => {
  await planner.open({ [`qplan:day:${TOMORROW}`]: SAVED_DAY });
  const day = (n) => planner.picker.getByRole('button', { name: new RegExp(` ${n} March 2026`) });
  const dot = (n) => day(n).evaluate((el) => getComputedStyle(el, '::after').content !== 'none');

  await planner.date.click();
  await expect(planner.picker).toContainText('March 2026');
  expect([await dot(11), await dot(12)]).toEqual([false, true]);

  await planner.picker.getByRole('button', { name: 'Next month' }).click();
  await expect(planner.picker).toContainText('April 2026');
  await planner.picker.getByRole('button', { name: 'Previous month' }).click();

  await day(12).click();
  await expect(planner.picker).toBeHidden();
  await expect(planner.date).toHaveText(/12 March 2026/);
  await expect(planner.event('Gym')).toHaveCount(1);
});

test('Esc or a click outside closes the calendar', async ({ planner, page }) => {
  await planner.open();
  await planner.date.click();
  await page.keyboard.press('Escape');
  await expect(planner.picker).toBeHidden();
  await planner.date.click();
  await expect(planner.picker).toBeVisible();
  await planner.scheduleSheet.getByRole('heading').click();
  await expect(planner.picker).toBeHidden();
});
