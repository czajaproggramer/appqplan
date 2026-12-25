export const QUARTERS = 96;               // 24h in 15-minute rows
export const NEW_EVENT_QUARTERS = 1;      // new events are 15 min long
export const DEFAULT_TODOS = 5;
export const PRIORITY_TODOS = 3;
export const DOUBLE_PRESS_MS = 400;       // second hour key within this time = +12h
export const DELETE_CONFIRM_MS = 800;     // second Delete within this time removes the event
export const FIRST_VISIBLE_HOUR = 6;      // the schedule opens scrolled to this hour
export const EVENT_TONES = ['peach', 'sage', 'rose', 'sky'];   // see --event-* in app.css

// Which key jumps to which hour: 0–9, then - for 10 and = for 11.
export const HOUR_KEYS = { Minus: 10, Equal: 11, NumpadSubtract: 10 };
for (let h = 0; h <= 9; h++) {
  HOUR_KEYS[`Digit${h}`] = h;
  HOUR_KEYS[`Numpad${h}`] = h;
}

export const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
export const PHONE_LAYOUT = window.matchMedia('(max-width: 720px)');   // keep in sync with the styles
