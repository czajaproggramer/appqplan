// Focus and scrolling: the few things that act on the page itself instead of changing state.
// Each one first lets Svelte draw pending changes (flushSync), so it works on the current
// page and still inside the key press or tap that caused it (phones need that to open the
// on-screen keyboard).
import { flushSync } from 'svelte';
import { FIRST_VISIBLE_HOUR } from './config.js';

const schedule = () => document.getElementById('schedule');
const todoInputs = () => [...document.querySelectorAll('.task-text')];

export function focusSchedule() {
  flushSync();
  schedule().focus({ preventScroll: true });
}

export function scrollToCursor(block = 'nearest') {
  flushSync();
  document.querySelector('.cursor').scrollIntoView({ block });
}

// Earlier hours are a scroll up.
export function scrollToFirstHour() {
  flushSync();
  const row = document.querySelectorAll('.row')[FIRST_VISIBLE_HOUR * 4];
  schedule().scrollTop += row.getBoundingClientRect().top - schedule().getBoundingClientRect().top - 12;
}

export const focusedTodo = () => todoInputs().indexOf(document.activeElement);

// The caret goes to the end, or where `selection` ([start, end]) says.
export function focusTodo(index, selection) {
  flushSync();
  const input = todoInputs()[index];
  if (!input) return;
  input.focus();
  input.setSelectionRange(...(selection ?? [input.value.length, input.value.length]));
}
