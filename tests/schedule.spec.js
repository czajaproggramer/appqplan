const { test, expect } = require('./planner');

test.beforeEach(({ planner }) => planner.open());

test.describe('moving the cursor', () => {
  test('starts at the current time', async ({ planner }) => {
    await planner.expectCursorAt('10:15');
    await expect(planner.nowLine).toBeVisible();
    await expect(planner.nowLine).toHaveText('10:20am');
  });

  test('number keys jump to an hour, twice quickly adds 12 hours', async ({ planner }) => {
    await planner.keys.press('Digit9');
    await planner.expectCursorAt('09:00');
    await planner.keys.press('Digit9');
    await planner.expectCursorAt('21:00');
    await planner.keys.press('Digit9');
    await planner.expectCursorAt('09:00');
  });

  test('a slow second press stays in the morning', async ({ planner, page }) => {
    await planner.keys.press('Digit3');
    await page.clock.fastForward(500);
    await planner.keys.press('Digit3');
    await planner.expectCursorAt('03:00');
  });

  for (const [key, time] of [['Digit0', '00:00'], ['Minus', '10:00'], ['Equal', '11:00'], ['Numpad7', '07:00'], ['NumpadSubtract', '10:00']]) {
    test(`${key} jumps to ${time}`, async ({ planner }) => {
      await planner.keys.press(key);
      await planner.expectCursorAt(time);
    });
  }

  test('arrows move 15 minutes and stop at the ends of the day', async ({ planner }) => {
    await planner.keys.press('Digit0');
    await planner.keys.press('ArrowUp');
    await planner.expectCursorAt('00:00');
    await planner.keys.press('ArrowDown');
    await planner.expectCursorAt('00:15');

    await planner.jumpTo(23);
    for (let i = 0; i < 5; i++) await planner.keys.press('ArrowDown');
    await planner.expectCursorAt('23:45');
  });

  test('a click moves it, and it stays in view', async ({ planner }) => {
    await planner.jumpTo(21);
    await expect(planner.cursor).toBeInViewport();
    await planner.jumpTo(8);
    const cursor = await planner.cursor.boundingBox();
    await planner.page.mouse.click(cursor.x + 200, cursor.y + cursor.height * 2.5);
    await planner.expectCursorAt('08:30');
  });
});

test.describe('events', () => {
  test('typing adds a 15-minute event, Enter finishes and moves past it', async ({ planner }) => {
    await planner.jumpTo(9);
    await planner.keys.type('Gym class');
    await expect(planner.editor.filter({ visible: true })).toBeFocused();
    await expect(planner.editor.filter({ visible: true })).toHaveValue('Gym class');
    await planner.keys.press('Enter');

    await expect(planner.events).toHaveCount(1);
    await expect(planner.event('Gym class')).toContainText('9am – 9:15am');
    await planner.expectCursorAt('09:15');
    await expect(planner.schedule).toBeFocused();
  });

  test('events can be typed one after another without touching the mouse', async ({ planner }) => {
    await planner.jumpTo(9);
    for (const name of ['One', 'Two', 'Three']) {
      await planner.keys.type(name);
      await planner.keys.press('Enter');
    }
    await expect(planner.event('One')).toContainText('9am – 9:15am');
    await expect(planner.event('Two')).toContainText('9:15am – 9:30am');
    await expect(planner.event('Three')).toContainText('9:30am – 9:45am');
  });

  test('↓ and ↑ change the length while typing, never below 15 minutes', async ({ planner }) => {
    await planner.jumpTo(9);
    await planner.keys.type('Work');
    for (let i = 0; i < 3; i++) await planner.keys.press('ArrowDown');
    await expect(planner.events).toContainText('9am – 10am');
    await planner.keys.press('ArrowUp');
    await expect(planner.events).toContainText('9am – 9:45am');
    await planner.keys.type(' hard');   // the name keeps its focus and caret
    for (let i = 0; i < 9; i++) await planner.keys.press('ArrowUp');
    await planner.keys.press('Enter');
    await expect(planner.event('Work hard')).toContainText('9am – 9:15am');
  });

  test('an event stops where the next one starts, and at midnight', async ({ planner }) => {
    await planner.add(10, 'Later');
    await planner.jumpTo(9);
    await planner.keys.type('Earlier');
    for (let i = 0; i < 9; i++) await planner.keys.press('ArrowDown');
    await planner.keys.press('Enter');
    await expect(planner.event('Earlier')).toContainText('9am – 10am');

    await planner.jumpTo(23);
    await planner.keys.type('Night');
    for (let i = 0; i < 9; i++) await planner.keys.press('ArrowDown');
    await planner.keys.press('Enter');
    await expect(planner.event('Night')).toContainText('11pm – 12am');
    await planner.expectCursorAt('23:45');
  });

  test('Enter edits the name, typing replaces it', async ({ planner }) => {
    await planner.add(9, 'Gym');
    await planner.jumpTo(9);
    await planner.keys.press('Enter');
    await planner.keys.type(' and swim');
    await planner.keys.press('Enter');
    await expect(planner.event('Gym and swim')).toHaveCount(1);

    await planner.jumpTo(9);
    await planner.keys.type('Run');
    await planner.keys.press('Enter');
    await expect(planner.events).toHaveCount(1);
    await expect(planner.event('Run')).toContainText('9am – 9:15am');
  });

  test('a double click edits an event', async ({ planner }) => {
    await planner.add(9, 'Gym');
    await planner.event('Gym').dblclick({ position: { x: 20, y: 10 } });
    await planner.keys.type('!');
    await planner.keys.press('Enter');
    await expect(planner.event('Gym!')).toHaveCount(1);
  });

  test('Delete needs a second press', async ({ planner, page }) => {
    await planner.add(9, 'Gym');
    await planner.jumpTo(9);
    await planner.keys.press('Delete');
    await expect(planner.events.getByText('Press delete again')).toBeVisible();

    await page.clock.fastForward(900);   // too late: it's safe again
    await expect(planner.events.getByText('Press delete again')).toBeHidden();
    await planner.keys.press('Delete');
    await expect(planner.events).toHaveCount(1);
    await planner.keys.press('Backspace');
    await expect(planner.events).toHaveCount(0);
  });

  test('moving the cursor cancels a pending delete', async ({ planner }) => {
    await planner.add(9, 'Gym');
    await planner.jumpTo(9);
    await planner.keys.press('Delete');
    await planner.keys.press('ArrowDown');
    await planner.keys.press('ArrowUp');
    await planner.keys.press('Delete');
    await expect(planner.events).toHaveCount(1);
  });

  test('the bin deletes at once', async ({ planner }) => {
    await planner.add(9, 'Gym');
    await planner.event('Gym').hover();
    await planner.event('Gym').getByRole('button', { name: 'Delete event' }).click();
    await expect(planner.events).toHaveCount(0);
    await expect(planner.schedule).toBeFocused();
  });

  test('leaving an event without a name removes it', async ({ planner }) => {
    await planner.jumpTo(9);
    await planner.keys.type('G');
    await planner.keys.press('Backspace');
    await planner.keys.press('Enter');
    await expect(planner.events).toHaveCount(0);
  });

  test('clicking elsewhere finishes the event, Esc does nothing', async ({ planner }) => {
    await planner.jumpTo(9);
    await planner.keys.type('Gym');
    await planner.keys.press('Escape');
    await expect(planner.editor.filter({ visible: true })).toBeFocused();
    await planner.todos.first().click();
    await expect(planner.editor.filter({ visible: true })).toHaveCount(0);
    await expect(planner.event('Gym')).toHaveCount(1);
    await expect(planner.todos.first()).toBeFocused();
  });

  test('neighbours get different colours', async ({ planner }) => {
    await planner.jumpTo(9);
    for (const name of ['A', 'B', 'C', 'D', 'E', 'F']) {
      await planner.keys.type(name);
      await planner.keys.press('Enter');
    }
    const colours = await planner.events.evaluateAll((els) => els
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
      .map((el) => getComputedStyle(el).backgroundColor));
    colours.slice(1).forEach((colour, i) => expect(colour).not.toBe(colours[i]));
  });
});

test('the time format switches everywhere and is remembered', async ({ planner, page }) => {
  await planner.add(14, 'Call');
  await expect(planner.event('Call')).toContainText('2pm – 2:15pm');
  await expect(planner.hourLabels.nth(14)).toHaveText('2pm');

  await page.getByRole('button', { name: '24h' }).click();
  await expect(planner.event('Call')).toContainText('14:00 – 14:15');
  await expect(planner.hourLabels.nth(14)).toHaveText('14:00');
  await expect(planner.nowLine).toHaveText('10:20');

  await page.reload();
  await expect(page.getByRole('button', { name: '24h' })).toHaveAttribute('aria-pressed', 'true');
  await expect(planner.event('Call')).toContainText('14:00 – 14:15');
  expect(await planner.stored('qplan:settings')).toEqual({ timeFormat: '24h' });
});
