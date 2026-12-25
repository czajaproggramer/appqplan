const { test, expect } = require('./planner');

test.beforeEach(async ({ planner }) => {
  await planner.open();
  await planner.todos.first().click();
});

// The caret position in a to-do line.
const caret = (input) => input.evaluate((el) => [el.selectionStart, el.selectionEnd]);

test('starts with five lines, and Enter on the last one adds another', async ({ planner }) => {
  await expect(planner.todos).toHaveCount(5);
  for (const text of ['One', 'Two', 'Three', 'Four', 'Five']) {
    await planner.keys.type(text);
    await planner.keys.press('Enter');
  }
  await expect(planner.todos).toHaveCount(6);
  await expect(planner.todos.nth(5)).toBeFocused();
  await expect(planner.todos.nth(4)).toHaveValue('Five');
});

test('Shift+Enter ticks and unticks, and so does the checkbox', async ({ planner }) => {
  await planner.keys.type('Write');
  await planner.keys.press('Shift+Enter');
  await expect(planner.ticks.first()).toBeChecked();
  await expect(planner.todos.first()).toBeFocused();
  await expect(planner.todos.first()).toHaveCSS('text-decoration-line', 'line-through');
  await planner.keys.press('Shift+Enter');
  await expect(planner.ticks.first()).not.toBeChecked();
  await planner.ticks.first().click();
  await expect(planner.ticks.first()).toBeChecked();
  expect((await planner.storedDay()).todos[0]).toEqual({ text: 'Write', done: true });
});

test('Backspace removes an empty extra line but never the first five', async ({ planner }) => {
  await planner.todos.nth(4).click();
  await planner.keys.press('Enter');
  await expect(planner.todos).toHaveCount(6);
  await planner.keys.press('Backspace');
  await expect(planner.todos).toHaveCount(5);
  await expect(planner.todos.nth(4)).toBeFocused();
  await planner.keys.press('Backspace');
  await expect(planner.todos).toHaveCount(5);
});

test('arrows move between lines, with the caret at the end', async ({ planner }) => {
  await planner.keys.type('First');
  await planner.keys.press('ArrowDown');
  await expect(planner.todos.nth(1)).toBeFocused();
  await planner.keys.press('ArrowUp');
  await expect(planner.todos.nth(0)).toBeFocused();
  expect(await caret(planner.todos.nth(0))).toEqual([5, 5]);
  await planner.keys.press('ArrowUp');
  await expect(planner.todos.nth(0)).toBeFocused();
});

for (const mod of ['Control', 'Meta']) {
  test(`${mod}+↑↓ moves a line and keeps focus and caret`, async ({ planner }) => {
    await planner.keys.type('First');
    await planner.keys.press('Shift+Enter');
    await planner.keys.press('Enter');
    await planner.keys.type('Second');
    await planner.keys.press('ArrowUp');
    await planner.keys.press('ArrowLeft');
    await planner.keys.press('ArrowLeft');

    await planner.keys.press(`${mod}+ArrowDown`);
    await expect(planner.todos.nth(0)).toHaveValue('Second');
    await expect(planner.todos.nth(1)).toHaveValue('First');
    await expect(planner.todos.nth(1)).toBeFocused();
    await expect(planner.ticks.nth(1)).toBeChecked();   // the tick moves along
    await expect(planner.ticks.nth(0)).not.toBeChecked();
    expect(await caret(planner.todos.nth(1))).toEqual([3, 3]);

    await planner.keys.press(`${mod}+ArrowUp`);
    await expect(planner.todos.nth(0)).toHaveValue('First');
    await expect(planner.todos.nth(0)).toBeFocused();
    await planner.keys.press(`${mod}+ArrowUp`);   // already at the top
    await expect(planner.todos.nth(0)).toHaveValue('First');
  });
}

test('a line moves out of the priorities, and past the end adds a line', async ({ planner }) => {
  await planner.todos.nth(2).click();
  await planner.keys.type('Move me');
  for (let i = 3; i <= 5; i++) {
    await planner.keys.press('Control+ArrowDown');
    await expect(planner.todos.nth(i)).toHaveValue('Move me');
    await expect(planner.todos.nth(i)).toBeFocused();
  }
  await expect(planner.todos).toHaveCount(6);
});

test('hour keys typed in a to-do are just text', async ({ planner }) => {
  await planner.keys.type('9-5=4');
  await expect(planner.todos.first()).toHaveValue('9-5=4');
  await planner.expectCursorAt('10:15');
});
