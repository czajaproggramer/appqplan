// localStorage. The keys and the shape of what's in them are a contract with everyone's
// saved days: see architecture.md before changing them.
import { dayKey } from './time.js';

const DAY_PREFIX = 'qplan:day:';   // + YYYY-MM-DD, only non-empty days
export const SETTINGS_KEY = 'qplan:settings';
export const SYNC_KEY = 'qplan:sync';

export function storageGet(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
export function storageSet(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage full or blocked — the planner still works for this session */ }
}

// Days, by their YYYY-MM-DD key. null means nothing is planned.
export const getDay = (key) => storageGet(DAY_PREFIX + key);
export const setDay = (key, day) => storageSet(DAY_PREFIX + key, day);
export const hasPlans = (date) => getDay(dayKey(date)) !== null;

export function savedDayKeys() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(DAY_PREFIX))
      .map((key) => key.slice(DAY_PREFIX.length));
  } catch {
    return [];   // storage blocked
  }
}

// Data saved before the app was renamed to QPlan moves to the new keys.
export function migrateOldKeys() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith('quickplanner:')) continue;
      localStorage.setItem(key.replace('quickplanner:', 'qplan:'), localStorage.getItem(key));
      localStorage.removeItem(key);
    }
  } catch { /* storage blocked */ }
}
