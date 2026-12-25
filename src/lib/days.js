// Switching days, and showing changes to the open day that came from another device.
import { FIRST_VISIBLE_HOUR } from './config.js';
import { planner, readSavedDay } from './planner.svelte.js';
import { cancelDelete, commitEdit } from './schedule.js';
import { isSameDay, startOfDay } from './time.js';
import { focusTodo, focusedTodo, scrollToFirstHour } from './view.js';

export function openDay(date) {
  if (planner.editingId !== null) commitEdit();   // saves to the day being left
  cancelDelete();

  const now = new Date();
  planner.date = startOfDay(date);
  planner.now = now;
  Object.assign(planner, readSavedDay());
  planner.cursor = isSameDay(planner.date, now)
    ? Math.floor((now.getHours() * 60 + now.getMinutes()) / 15)
    : FIRST_VISIBLE_HOUR * 4;
}

export function showDay(date) {
  openDay(date);
  scrollToFirstHour();
}

// Updates the existing to-do lines instead of replacing them, so ticks animate and the
// cursor, scroll and focused line stay put. Not called while an event is being edited.
export function reloadDay() {
  const focused = focusedTodo();
  const { todos, events } = readSavedDay();
  cancelDelete();
  todos.forEach((todo, i) => {
    if (planner.todos[i]) Object.assign(planner.todos[i], todo);
    else planner.todos.push(todo);
  });
  planner.todos.length = todos.length;
  planner.events = events;
  if (focused >= todos.length) focusTodo(todos.length - 1);
}
