// The one place that knows how to find things on the page. Specs describe what a person does
// and sees; when the markup changes, only this file should need an edit.
const { test: base, expect } = require('@playwright/test');

// A Wednesday morning. The clock keeps running from here.
const NOW = '2026-03-11T10:20:00+01:00';
const TODAY = '2026-03-11';

class Planner {
  constructor(page) {
    this.page = page;
    this.keys = page.keyboard;

    this.date = page.locator('#date');
    this.previousDay = page.getByRole('button', { name: 'Previous day' });
    this.nextDay = page.getByRole('button', { name: 'Next day' });
    this.picker = page.getByRole('dialog', { name: 'Choose a day' });
    this.exportButton = page.getByRole('button', { name: 'Export events' });
    this.printButton = page.getByRole('button', { name: /^Print/ });

    this.todoSheet = page.getByRole('region', { name: 'To do' });
    this.todos = this.todoSheet.getByRole('textbox');
    this.ticks = this.todoSheet.getByRole('checkbox');

    this.scheduleSheet = page.getByRole('region', { name: 'Schedule' });
    this.schedule = page.getByLabel('Hourly schedule');
    this.events = page.locator('.event');
    this.editor = this.schedule.getByRole('textbox');   // only visible while editing
    this.cursor = page.locator('.cursor');
    this.nowLine = page.locator('.now-line');
    this.hourLabels = page.locator('.row-label');
  }

  // Opens the app. `saved` fills localStorage first: { key: value }.
  async open(saved = {}) {
    await this.page.clock.install({ time: new Date(NOW) });
    await this.page.addInitScript((data) => {
      if (sessionStorage.getItem('seeded')) return;   // keep what the app saved across reloads
      sessionStorage.setItem('seeded', '1');
      for (const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
    }, saved);
    await this.page.goto('/');
    await expect(this.date).not.toBeEmpty();
  }

  event(name) {
    return this.events.filter({ hasText: name });
  }

  // Jumps to an hour, with a double press for 12–23. Waits first, so that an earlier press
  // of the same key doesn't count as the first of the two.
  async jumpTo(hour) {
    const key = { 10: 'Minus', 11: 'Equal' }[hour % 12] || `Digit${hour % 12}`;
    await this.page.clock.fastForward(500);
    await this.keys.press(key);
    if (hour >= 12) await this.keys.press(key);
  }

  async add(hour, name) {
    await this.jumpTo(hour);
    await this.keys.type(name);
    await this.keys.press('Enter');
  }

  // Where the cursor is, as "HH:MM", measured on screen.
  async cursorTime() {
    const quarter = await this.cursor.evaluate((el) => {
      const row = el.getBoundingClientRect();
      return Math.round((row.top - el.parentElement.getBoundingClientRect().top) / row.height);
    });
    return `${String(Math.floor(quarter / 4)).padStart(2, '0')}:${String((quarter % 4) * 15).padStart(2, '0')}`;
  }

  async expectCursorAt(time) {
    await expect.poll(() => this.cursorTime()).toBe(time);
  }

  // The parsed localStorage value, or null.
  stored(key) {
    return this.page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  }

  storedDay(day = TODAY) {
    return this.stored(`qplan:day:${day}`);
  }
}

const test = base.extend({
  planner: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error));
    await use(new Planner(page));
    expect(errors, 'errors thrown by the page').toEqual([]);
  },
});

module.exports = { test, expect, TODAY };
