// Everything you can do in the schedule: move the cursor, add, edit, resize and delete events.
import {
  DELETE_CONFIRM_MS, DOUBLE_PRESS_MS, EVENT_TONES, HOUR_KEYS, NEW_EVENT_QUARTERS, QUARTERS,
} from './config.js';
import { newEventId, planner, saveDay } from './planner.svelte.js';
import { focusSchedule, scrollToCursor } from './view.js';

let lastHourPress = null;   // { code, time, pm }
let deleteTimer = null;

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const getEvent = (id) => planner.events.find((e) => e.id === id);
const eventAt = (q) => planner.events.find((e) => e.start <= q && q < e.end);
const removeEvent = (id) => { planner.events = planner.events.filter((e) => e.id !== id); };

// The earliest quarter at or after q where another event starts (or midnight).
function nextStartFrom(q, ignoreId) {
  const starts = planner.events.filter((e) => e.id !== ignoreId && e.start >= q).map((e) => e.start);
  return Math.min(QUARTERS, ...starts);
}

// A random tone, avoiding the ones of events directly touching this range when possible.
function pickTone(start, end) {
  const neighbours = planner.events
    .filter((e) => e.end === start || e.start === end)
    .map((e) => e.tone);
  const free = EVENT_TONES.filter((tone) => !neighbours.includes(tone));
  const options = free.length ? free : EVENT_TONES;
  return options[Math.floor(Math.random() * options.length)];
}

/* ---------- Cursor ---------- */
export function setCursor(q, block) {
  planner.cursor = clamp(q, 0, QUARTERS - 1);
  cancelDelete();
  scrollToCursor(block);
}

function jumpToHour(code) {
  const now = performance.now();
  const pm = Boolean(lastHourPress)
    && lastHourPress.code === code
    && !lastHourPress.pm
    && now - lastHourPress.time < DOUBLE_PRESS_MS;
  lastHourPress = { code, time: now, pm };
  setCursor((HOUR_KEYS[code] + (pm ? 12 : 0)) * 4, 'center');
}

/* ---------- Adding and editing ---------- */
// Typing on an empty slot creates a 15-min event; on an existing event it replaces the name.
function typeAt(q, text) {
  const existing = eventAt(q);
  if (existing) {
    startEdit(existing.id, text);
    return;
  }
  const end = Math.min(q + NEW_EVENT_QUARTERS, nextStartFrom(q));
  const id = newEventId();
  planner.events.push({ id, start: q, end, name: '', tone: pickTone(q, end) });
  startEdit(id, text);
}

// Without text the current name stays. EventBlock.svelte focuses the input.
export function startEdit(id, text) {
  const event = getEvent(id);
  cancelDelete();
  if (text !== undefined) event.name = text;
  planner.editingId = id;
  planner.cursor = event.end - 1;
  saveDay();
  scrollToCursor();
}

export function renameEvent(event, name) {
  event.name = name;
  saveDay();
}

export function resizeEditing(delta) {
  const event = getEvent(planner.editingId);
  if (!event) return;
  if (delta > 0 && event.end < nextStartFrom(event.end, event.id)) event.end++;
  if (delta < 0 && event.end - event.start > 1) event.end--;
  planner.cursor = event.end - 1;
  saveDay();
  scrollToCursor();
}

// Leaves edit mode. The cursor moves past the event, and one without a name is removed.
export function commitEdit() {
  const event = getEvent(planner.editingId);
  planner.editingId = null;
  if (!event) return;
  event.name = event.name.trim();
  if (event.name) planner.cursor = Math.min(event.end, QUARTERS - 1);
  else removeEvent(event.id);
  saveDay();
}

function finishEdit() {
  commitEdit();
  focusSchedule();
  scrollToCursor();
}

/* ---------- Deleting ---------- */
export function deleteEvent(id) {
  if (planner.editingId === id) planner.editingId = null;
  cancelDelete();
  removeEvent(id);
  saveDay();
}

export function cancelDelete() {
  clearTimeout(deleteTimer);
  planner.pendingDeleteId = null;
}

// The first Delete asks, a second one soon after deletes.
function requestDelete() {
  const event = eventAt(planner.cursor);
  if (!event) return;
  if (planner.pendingDeleteId === event.id) {
    deleteEvent(event.id);
    return;
  }
  cancelDelete();
  planner.pendingDeleteId = event.id;
  deleteTimer = setTimeout(cancelDelete, DELETE_CONFIRM_MS);
}

/* ---------- Keys and taps ---------- */
export function onScheduleKey(e) {
  if (planner.editingId !== null) return;   // the event's input handles its own keys
  if (e.metaKey || e.ctrlKey) return;

  if (e.code in HOUR_KEYS && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    jumpToHour(e.code);
    return;
  }

  switch (e.key) {
    case 'ArrowUp':
      e.preventDefault();
      setCursor(planner.cursor - 1);
      return;
    case 'ArrowDown':
      e.preventDefault();
      setCursor(planner.cursor + 1);
      return;
    case 'Enter': {
      const event = eventAt(planner.cursor);
      if (event) {
        e.preventDefault();
        startEdit(event.id);
      }
      return;
    }
    case 'Backspace':
    case 'Delete':
      e.preventDefault();
      requestDelete();
      return;
  }

  if (e.key.length === 1 && e.key.trim() !== '') {
    e.preventDefault();
    typeAt(planner.cursor, e.key);
  }
}

// Keys while typing an event's name.
export function onEditKey(e) {
  e.stopPropagation();
  if (e.isComposing) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); resizeEditing(1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); resizeEditing(-1); }
  else if (e.key === 'Enter') { e.preventDefault(); finishEdit(); }
  else if (e.key === 'Escape') { e.preventDefault(); }
}

// Touch devices have no arrow keys or typing without an input: a tap opens the editor.
export function tapAt(q) {
  planner.cursor = clamp(q, 0, QUARTERS - 1);
  const existing = eventAt(planner.cursor);
  if (existing) startEdit(existing.id);
  else typeAt(planner.cursor, '');
}
