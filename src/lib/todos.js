// Everything you can do in the to-do list.
import { DEFAULT_TODOS } from './config.js';
import { emptyTodo, planner, saveDay } from './planner.svelte.js';
import { focusTodo } from './view.js';

export function setTodoText(todo, text) {
  todo.text = text;
  saveDay();
}

export function setTodoDone(todo, done) {
  todo.done = done;
  saveDay();
}

function addTodo() {
  planner.todos.push(emptyTodo());
  saveDay();
}

function removeTodo(index) {
  planner.todos.splice(index, 1);
  saveDay();
}

// Swaps a to-do with the line above or below, which may be empty. Moving past the last line
// adds one. Focus and the caret stay on the moved to-do.
function moveTodo(index, delta, selection) {
  const { todos } = planner;
  const target = index + delta;
  if (target < 0) return;
  if (target === todos.length) todos.push(emptyTodo());
  [todos[index], todos[target]] = [todos[target], todos[index]];
  saveDay();
  focusTodo(target, selection);
}

export function onTodoKey(e, todo, index) {
  if (e.isComposing) return;
  const isArrow = e.key === 'ArrowUp' || e.key === 'ArrowDown';
  const delta = e.key === 'ArrowUp' ? -1 : 1;

  if (e.key === 'Enter' && e.shiftKey) {
    e.preventDefault();
    setTodoDone(todo, !todo.done);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (index === planner.todos.length - 1) addTodo();
    focusTodo(index + 1);
  } else if (e.key === 'Backspace' && todo.text === '' && index >= DEFAULT_TODOS) {
    e.preventDefault();
    removeTodo(index);
    focusTodo(index - 1);
  } else if (isArrow && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    moveTodo(index, delta, [e.target.selectionStart, e.target.selectionEnd]);
  } else if (isArrow) {
    e.preventDefault();
    focusTodo(index + delta);
  }
}
