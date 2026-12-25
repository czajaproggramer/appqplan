// What's on the page: the day shown, its to-dos and events, and the settings. Components
// read this state and redraw when it changes; the actions that change it are in
// schedule.js, todos.js and days.js.
import { DEFAULT_TODOS } from './config.js';
import { SETTINGS_KEY, getDay, migrateOldKeys, setDay, storageGet, storageSet } from './storage.js';
import { dayKey } from './time.js';

migrateOldKeys();

export const planner = $state({
  date: null,              // the day shown, local midnight
  now: new Date(),         // for the "now" line, kept current by Schedule.svelte
  todos: [],               // { text, done }, the first PRIORITY_TODOS are priorities
  events: [],              // { id, start, end, name, tone } — start/end in quarters, end exclusive
  cursor: 0,               // quarter index, 0..95
  editingId: null,         // id of the event whose name is being typed
  pendingDeleteId: null,   // id of the event that one more Delete removes
});

export const settings = $state({ timeFormat: '12h', ...storageGet(SETTINGS_KEY) });   // '12h' | '24h'

// Told about every saved change. sync.js replaces these to copy changes to the cloud.
export const syncHooks = {
  dayChanged(key) {},   // key: YYYY-MM-DD
  settingsChanged() {},
};

let nextEventId = 1;
export const newEventId = () => nextEventId++;

export const emptyTodo = () => ({ text: '', done: false });

// Every action that changes to-dos or events ends with this. It's deliberately not automatic:
// a change that came from another device must not be saved as if it were made here.
export function saveDay() {
  const events = planner.events
    .filter((e) => e.name.trim())
    .map(({ id, start, end, name, tone }) => ({ id, start, end, name: name.trim(), tone }));
  const todos = planner.todos.map(({ text, done }) => ({ text, done }));
  const isEmpty = events.length === 0 && todos.every((t) => !t.text.trim());
  const day = isEmpty ? null : { todos, events };
  const key = dayKey(planner.date);
  if (JSON.stringify(getDay(key)) === JSON.stringify(day)) return;   // nothing really changed
  setDay(key, day);
  syncHooks.dayChanged(key);
}

// The shown day as saved, ready to show: at least DEFAULT_TODOS lines.
export function readSavedDay() {
  const saved = getDay(dayKey(planner.date));
  const todos = (saved?.todos || []).map((t) => ({ text: t.text || '', done: !!t.done }));
  while (todos.length < DEFAULT_TODOS) todos.push(emptyTodo());
  const events = (saved?.events || []).map((e) => ({ ...e }));
  nextEventId = Math.max(0, ...events.map((e) => e.id)) + 1;
  return { todos, events };
}

export function setTimeFormat(format) {
  settings.timeFormat = format;
  storageSet(SETTINGS_KEY, settings);
  syncHooks.settingsChanged();
}
