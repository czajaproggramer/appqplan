# QPlan architecture

The source of truth for how QPlan is built. Read this before changing code. Keep it current: if a change makes any part of this file wrong, update it in the same commit.

QPlan is a keyboard-first, one-day planner that runs entirely in the browser. Each day has a to-do list (the first three lines are highlighted priorities) and a 24-hour schedule in 15-minute rows. Days are saved in `localStorage`. Logging in with Google (optional) syncs days and settings across devices through Firebase, and can send the day's blocks one way to a "QPlan" calendar in Google Calendar. A day can be printed as an A4 PNG and its events exported as an `.ics` calendar file. Live at https://q-plan.netlify.app.

**Svelte 5, built by Vite into static files.** Plain JavaScript, no TypeScript, no SvelteKit. Nothing runs on a server except three Netlify Functions for Google Calendar (§4, §7). In the browser, the only code loaded from elsewhere is Google's: the Firebase SDK, loaded by `sync.js` only for people who log in, and Google Identity Services (`accounts.google.com/gsi/client`, which Google doesn't let you pin to a version), loaded by `calendar.js` only when someone opens the account menu to connect Google Calendar.

---

## 1. Repository map

| Path | What it is |
|---|---|
| `index.html` | An empty page that loads `src/main.js`. |
| `src/main.js` | Startup (§2). |
| `src/App.svelte` | The page: header, the two sheets, dialogs, the phone switch, and the shortcuts that work anywhere. |
| `src/app.css` | Shared styles: tokens, base, paper sheet, button, keyboard hint. Everything else is styled inside its component. |
| `src/components/` | What you see, one file per piece: `schedule/`, `todos/`, `header/`, `dialogs/`, plus `Icon` and `Segmented` (a switch between options). |
| `src/lib/` | What it does: state, actions, storage, sync, print, export. No markup. |
| `public/` | Served as is: `manifest.json` and `logos/` (the app uses `1-q-tick.svg`, `1-q-tick-icon.svg`, `192.png` and `512.png`; the rest are concepts). |
| `tests/` | Browser tests (Playwright). `planner.js` is the only file that knows the page's markup. |
| `.github/workflows/ci.yml` | Runs all tests on every pull request and on `main`. |
| `netlify/functions/` | `calendar-connect`, `calendar-sync`, `calendar-disconnect`. Shared code in `netlify/lib/calendar.mjs`, its test in `netlify/test/`. |
| `firebase/` | Firestore security rules, Firebase and Google Calendar setup steps, and the emulator config. The rules are pasted into the Firebase console by hand. |
| `ruled-design-system/` | The **Ruled** design system: tokens, fonts, component specs. Treat as a vendored dependency (read it, don't edit it). |
| `vite.config.js`, `playwright.config.js`, `netlify.toml`, `.nvmrc`, `package.json` | Build, test, deploy, Node version, and commands. `firebase-admin` is the functions' only dependency; Svelte, Vite and Playwright are for development. |

---

## 2. How the page runs

`main.js`: `openDay(today)` fills the state → `mount(App)` draws it → scroll to 06:00 → fetch the print fonts → `startCalendar()` and `startSync()`, which loads Firebase straight away if this device was logged in.

**The loop:** a key, click or tap calls an **action** in `src/lib/` → the action changes `planner` and calls `saveDay()` → Svelte redraws the components that use what changed.

- Components read state and call actions. They don't change `planner` themselves.
- **Saving is explicit.** Every action that changes to-dos or events ends with `saveDay()`. Don't turn it into an effect: a change arriving from another device would be saved as if it were made here, and sent back.
- **Focus and scrolling** are in `src/lib/view.js`. Its functions first draw pending changes (`flushSync`), so they work on the current page and inside the key press or tap that caused them (phones need that to open the keyboard).
- Imports go one way: `config`, `time`, `icons`, `storage` → `planner.svelte.js` → `schedule.js`, `todos.js` → `days.js` → `sync.js` → `calendar.js`. Where a lower file has to tell a higher one something, the higher one fills in a hook (`syncHooks`, `calendarHooks`).

---

## 3. Data model

### Time: quarters

All schedule times are **quarter-hour indexes**: `0` = 00:00, `1` = 00:15, … `95` = 23:45, `96` = 00:00 at the end of the day.

- `QUARTERS = 96`. Event `end` is **exclusive**, so an event can end at `96` (midnight). The cursor is always `0..95`.
- Hour `h` is quarter `h * 4`.
- Formatting is in `src/lib/time.js` (`formatClock`, `formatQuarter`, `formatRange`). The format is always passed in: `'12h'` gives `9:30am`, `'24h'` gives `09:30`.

### State (in memory, `src/lib/planner.svelte.js`)

```js
planner = {
  date,              // the day shown, a Date at local midnight
  now,               // the current time, refreshed every 30 s for the "now" line
  todos,             // [{ text, done }]; at least DEFAULT_TODOS (5); the first PRIORITY_TODOS (3) are priorities
  events,            // [{ id, start, end, name, tone }]
  cursor,            // quarter 0..95
  editingId,         // id of the event whose name is being typed, or null
  pendingDeleteId,   // id of the event that one more Delete removes, or null
}
settings = { timeFormat: '12h' | '24h' }   // '12h' (am/pm) is the default
```

Both are Svelte `$state`: components that read them redraw when they change. The account menu's and dialogs' state is `account` and `calendar` in `src/lib/account.svelte.js`.

**Event invariants**
- Events never overlap. `nextStartFrom(q, ignoreId)` gives the limit for creating or extending an event.
- An event is at least 1 quarter long. New events are `NEW_EVENT_QUARTERS` (1) long.
- `tone` is one of `EVENT_TONES` (`peach`, `sage`, `rose`, `sky`), chosen at creation by `pickTone`, which avoids the tones of touching neighbours. It maps to `--event-<tone>` in `app.css`. Events saved without a tone render as peach.
- An event with an empty (trimmed) name is never saved, and is removed when editing ends.

### Storage (`localStorage`, `src/lib/storage.js`) — a contract, see `CLAUDE.md`

| Key | Value |
|---|---|
| `qplan:day:YYYY-MM-DD` | `{ todos: [{ text, done }], events: [{ id, start, end, name, tone }] }` |
| `qplan:settings` | `{ timeFormat: '12h' \| '24h' }` |
| `qplan:sync` | Sync bookkeeping (`sync.js`): `{ uid, loggedIn, days: { 'YYYY-MM-DD': { t, dirty } }, settings: { t, dirty } }`. `t` = when that copy was last edited (ms), `dirty` = not yet confirmed by the cloud. Written on every saved change, even while logged out. |

- **Only non-empty days are stored.** `saveDay()` removes the key when the day has no named events and no to-do text.
- Keys use the **local** date (`dayKey()`), not UTC.
- Access goes through `storageGet` / `storageSet`, which swallow errors (private mode, storage full), so the app keeps working without saving.
- `migrateOldKeys` moves old `quickplanner:*` keys to `qplan:*` at startup.
- **Never change these keys or shapes without a migration that keeps old days loading.**
- `saveDay()` writes only when the day actually changed (it compares with what's stored), and then calls `syncHooks.dayChanged(key)`. Opening a day never counts as a change.

### Cloud (Firestore, only for logged-in people)

| Document | Value |
|---|---|
| `users/{uid}` | `{ settings: { timeFormat }, settingsUpdatedAt, calendar? }`. `calendar` = `{ status: 'connected' \| 'reconnect' \| 'removed', email }`, written only by the calendar functions |
| `users/{uid}/days/{YYYY-MM-DD}` | `{ todos, events, deleted: false, updatedAt, tz, serverUpdatedAt }`, or `{ todos: [], events: [], deleted: true, … }` for a day that was emptied |
| `calendarLinks/{uid}` | Server only: `{ refreshToken, calendarId, googleSub, email, tz, syncedUntil, backfillFrom, connectedAt }` |

- Same shapes as `localStorage`, plus `updatedAt` (ms, device clock), `tz` (the IANA zone of the device that pushed the day: Google Calendar uses it) and `serverUpdatedAt` (server time, so the calendar function can find what changed whatever the device clocks say). `tz` and `serverUpdatedAt` exist only in the cloud, never in `localStorage`. Emptied days stay as `deleted: true` markers so other devices remove them too. Documents are only really deleted with the account.
- `firebase/firestore.rules`: each user reads and writes only `users/{their uid}/…`; browsers can't change `users/{uid}.calendar`, must set `serverUpdatedAt` to the request time (or leave it as it was), and can't touch `calendarLinks` at all.

---

## 4. Modules

### The planner (`src/lib/`)

| File | Responsibility | Exports worth knowing |
|---|---|---|
| `config.js` | Constants, the hour-jump keys, Mac and phone detection | `HOUR_KEYS`, `PHONE_LAYOUT`, … |
| `time.js` | Quarters, clock and date formatting, day keys | `formatRange`, `dayKey`, `addDays`, `isSameDay` |
| `icons.js` | Hand-drawn SVG paths; the checkbox is shared with the print | `ICONS`, `CHECK_BOX`, `CHECK_TICK` |
| `storage.js` | All `localStorage` keys and access | `getDay`, `setDay`, `hasPlans`, `savedDayKeys` |
| `planner.svelte.js` | The state (§3), saving and reading the day | `planner`, `settings`, `saveDay`, `readSavedDay`, `setTimeFormat`, `syncHooks` |
| `schedule.js` | Cursor, hour jumps, adding, editing, resizing and deleting events, and the schedule's keys | `onScheduleKey`, `onEditKey`, `setCursor`, `tapAt`, `startEdit`, `commitEdit` |
| `todos.js` | Ticking, typing, adding, removing and moving to-dos, and their keys | `onTodoKey` |
| `days.js` | Switching days (`openDay`, `showDay`) and showing changes from another device (`reloadDay`) | |
| `view.js` | Focus and scrolling | `focusSchedule`, `scrollToCursor`, `scrollToFirstHour`, `focusTodo` |

`reloadDay` shows a change from another device **in place**: it updates the existing to-do objects instead of replacing them, so ticks animate and the cursor, scroll and focused line stay put. Events are matched by id.

### Components (`src/components/`)

- `schedule/Schedule.svelte`: the sheet, the 96 rows, the "now" line, the cursor and clicks. The event list is inside `{#key planner.date}`, because event ids repeat across days.
- `schedule/EventBlock.svelte`: one event. Its input is always there and only shown while editing; an effect focuses it when editing starts.
- `todos/TodoList.svelte` and `TodoItem.svelte`: rows are keyed by the to-do object, so a moved line takes its tick along.
- `header/Header.svelte`: day arrows, logo, Export and Print (in a menu on phones). `DatePicker.svelte`: the date and its calendar, Monday-first and always 6 weeks. **Mouse only, by decision.** `AccountMenu.svelte`: everything about the account lives there and nowhere else.
- `dialogs/`: each one is a `Dialog` with an id, always on the page and opened with `askDialog(id)`. `data-autofocus` marks the button to focus (Svelte handles the plain `autofocus` attribute itself, too early for a dialog).

### Print (`src/lib/print.js`)
`printDay()` opens a blank tab **synchronously** (otherwise it's blocked as a pop-up), awaits `renderPng()`, then downloads `qplan-YYYY-MM-DD.png` and shows it in that tab.
- `buildDaySvg()` draws the page as an SVG in **millimetres** (A4 is 210 × 297). Layout constants are in `PAGE` at the top. Colours come from the CSS tokens (`readTokens`, `eventColor`, which turns `color-mix` values into hex). The fonts are embedded as data URLs (`loadPrintFonts`, awaited through `fontsReady`). Text is measured with a canvas so long names end in "…" (`fitText`).
- Print layout: date, then the to-do list in two columns (priorities numbered in the margin), then the schedule in **two columns**. The schedule starts at `PAGE.scheduleStartHour` (6:00), or at the hour of the earliest event if that's earlier, and ends at 00:00. Times are **always 24h**, whatever the setting.
- `renderPng()` draws the SVG onto a 2480 × 3508 canvas. `withDpi()` inserts a PNG `pHYs` chunk (with `crc32`) so apps treat the file as 300 DPI, which is A4 size.

### Export (`src/lib/export.js`)
`buildIcs()` writes one `VCALENDAR` with a `VEVENT` per named event. Times are local wall time converted to UTC (`…Z`), and `quarterToDate(day, 96)` rolls over to the next midnight. UIDs are stable (`YYYY-MM-DD-<id>@qplan`), so importing again updates events instead of duplicating them. Text is escaped and lines are folded at 75 bytes.

### Sync (`src/lib/sync.js`)
Optional: only runs once someone logs in.
- **Loading:** the Firebase SDK (pinned `FIREBASE_SDK` version, `firebase-app`, `-auth`, `-firestore` from gstatic) is imported on demand: when the pointer reaches the avatar (so the pop-up opens straight on the "Log in with Google" click), or at startup if `qplan:sync` says this device is logged in.
- **Log in:** Google pop-up (`signInWithPopup`). `onAuthChanged` → first log-in of this account on this device (`syncMeta.uid` differs) runs `linkAccount`, otherwise `listen`.
- **First log-in (`linkAccount`):** reads all the account's days. If both the device and the account have days, `#merge-dialog` asks: combine (newer edit of each date wins), keep only this device's, keep only the account's, or cancel (logs out). Whatever the device pushes gets the current time as `t`.
- **Live sync (`listen`):** `onSnapshot` on the days collection and the user document. A remote day newer than the local `t` is written to `localStorage`; if it's the open day, `refreshOpenDay` redraws it, waiting while an event is being edited or for `REMOTE_APPLY_DELAY_MS` after local typing. Local changes are pushed by `push()` after `PUSH_DELAY_MS`; a day stays `dirty` until the server confirms, so offline edits go up later (even after a reload). The newer edit of a day wins.
- **What people see:** `showStatus` sets `account.loggedIn` and `account.status`: "synced" (green breathing dot) when the last snapshot came from the server and no write failed, "offline" otherwise, "syncing" while connecting. `AccountMenu.svelte` shows it.
- **`calendarHooks`** (replaced by `calendar.js`): `statusChanged` gets `users/{uid}.calendar` from the user-document snapshot, `daySaved` fires when the server confirms a day, `loggedInChanged` from `showStatus`, `beforeAccountDelete` runs after re-authentication and before the data is deleted. `push()` adds `tz` and `serverUpdatedAt` to every day it writes.
- **Log out** stops syncing and keeps the device's days.
- **Delete account:** `#delete-dialog` (Cancel focused) → Google re-authentication pop-up → deletes all the user's documents, then the auth user. Local days stay. Other logged-in devices see their days removed, reload the user and are logged out by Firebase.
- `askDialog(id)` (`account.svelte.js`) opens a dialog and resolves to the button that closed it, on the form's `submit` (with `close` as the fallback for Esc), because some hidden or background tabs delay the `close` event.

### Google Calendar (`src/lib/calendar.js` and `netlify/`, one way: QPlan → Google)
Only for logged-in people: the calendar items are hidden while logged out. Setup: `firebase/README.md`.
- **Connect:** the account menu preloads Google Identity Services when it opens. "Connect to Google Calendar" first shows `#calendar-connect-dialog` (QPlan adds a "QPlan" calendar; moving, changing or deleting a QPlan block in Google is undone at the next sync; not shown when reconnecting). Its "Continue with Google" opens Google's consent pop-up (code flow, scope `calendar.app.created` + `openid email`, `login_hint` = the log-in email) and posts the one-time code to `calendar-connect` with the device's zone and today's key. The function swaps it for a refresh token and refuses it (revoking it) if the calendar permission was unticked, the Google account isn't the log-in account (Google `sub` vs the Firebase Google identity), or Google gave no refresh token (an older grant was still active: revoking it makes the next try work). It creates the "QPlan" calendar (or reuses the old one when reconnecting), saves `calendarLinks/{uid}`, sets `users/{uid}.calendar`, and backfills **today onward**.
- **Sync:** `calendar.js` asks `calendar-sync` to run `CALENDAR_SYNC_DELAY_MS` after the server confirms a saved day, and once per page load with today + 7 days as `heal`. The function never trusts the browser's data: it reads Firestore. Work order, resumable when a call runs out of its ~7 s (the reply says `more: true` and the browser calls again): backfill (by date), then days with `serverUpdatedAt` after `syncedUntil` (past days included once connected), then the `heal` days.
- **One day (`syncDay`), QPlan wins:** lists the day's QPlan events (by the private extended property `qplanDay`) and any event without that property in a ±14 h window around the date, deletes the ones QPlan doesn't have (hand-made events included), and creates or updates the rest. Event ids are `qp<YYYYMMDD>e<id>` (base32hex), so two syncs at once can't make duplicates; QPlan reuses event numbers, so a "409 already exists" (Google keeps deleted events) is answered by a `PUT` that restores it. Times are wall times with the day's `tz` (an event ending at 96 ends at 00:00 the next day), every event is yellow (Google colour 5, "Banana", whatever the QPlan tone), reminders are off, unnamed events are skipped.
- **States** (`users/{uid}.calendar.status`): `connected`; `reconnect` (Google refused the refresh token: access revoked in Google; the menu offers "Reconnect"); `removed` (the QPlan calendar was deleted in Google: the link is dropped, as if disconnected). No status = not connected.
- **Disconnect:** `#calendar-dialog` asks to delete the calendar from Google or keep it (frozen); `calendar-disconnect` then revokes access and drops the link. Deleting the account calls it first, deleting the calendar if the `#delete-calendar` box in `#delete-dialog` is ticked (shown only while connected).

### Styles
- `src/app.css` starts with the app tokens: `--hour-height` (96px, deliberately overriding Ruled's 64px so a 15-minute row is tall enough for a title), `--row-height` = hour / 4, the four `--event-*` tones (light tints built from Ruled tokens; yellow is reserved for the to-do highlighter), and `--status-synced` / `--danger`, because Ruled has no status colours.
- Component styles are scoped by Svelte. Use `:global(...)` only to style another component's elements.
- Layout:
  - **≥ 721px:** the page fits the viewport, and the schedule scrolls inside its own sheet.
  - **≤ 720px (phones):** one sheet at a time, chosen with the To do | Schedule switch fixed to the bottom of the screen; the whole page scrolls. The header (logo, account, menu, date and day arrows) stays pinned to the top, and so do the schedule's title and time format, just under it. Export and Print are in the menu. No keyboard hints, and the to-do sheet has no margin line or priority numbers.
  - **721–860px:** the header stacks (logo, then date, then actions).
  - **`(hover: none)` (touch screens):** the bin, extend and shorten buttons are always visible on events.
- Light theme only. Ruled ships a dark theme, but **the owner rejected dark mode**. Don't enable it.

---

## 5. Key flows

### Keyboard routing
1. **Schedule focused:** `onScheduleKey`.
   - Hour keys jump (a second press within `DOUBLE_PRESS_MS` adds 12 hours).
   - ↑/↓ move the cursor 15 minutes.
   - Enter on an event edits it, keeping its name.
   - Delete/Backspace twice within `DELETE_CONFIRM_MS` deletes the event.
   - Any other printable character starts an event (`typeAt`).
2. **While editing an event:** `onEditKey`, which stops the key from reaching the schedule: ↓/↑ resize, Enter finishes, Esc deliberately does nothing.
3. **Nothing focused:** `onStrayKey` in `App.svelte` focuses the schedule and forwards the key, so you can type without clicking first.
4. **To-do lines:** `onTodoKey`.
   - Enter goes to the next line, and on the last line adds one.
   - Shift+Enter toggles done.
   - Backspace on an empty extra line (beyond 5) removes it.
   - ↑/↓ move between lines.
   - Cmd/Ctrl+↑/↓ swaps the to-do with the line above or below, empty lines included; moving past the last line adds one. Focus and the caret stay on the moved to-do.
5. **Cmd/Ctrl+P** is caught in the capture phase in `App.svelte`, before all of the above.

Hour keys only navigate when there's no Shift or Alt. That's why event names can't *start* with a digit, `-` or `=`. Alt is allowed for typing so characters like Polish `ą` (Option+a) work.

### Event lifecycle
`typeAt(q, char)` replaces the name of an existing event, or adds a 1-quarter event, and calls `startEdit`, which sets `editingId` and moves the cursor to the event's last quarter. `resizeEditing(±1)` grows or shrinks it (up to the next event or midnight; at least 1 quarter). `commitEdit()` trims the name and either removes the event (empty name) or moves the cursor just past its end. Leaving the input also commits. A tap on a touch screen opens the editor directly (`tapAt`).

### Switching days
`openDay(date)` commits any edit (which saves the old day), reads the new day, and puts the cursor at the current time today or at 06:00 on other days. `showDay` also scrolls so that 06:00 is the first visible hour.

---

## 6. Design system: Ruled

`ruled-design-system/README.md` is the visual spec: the paper metaphor, handwriting font (Patrick Hand) for user content and Karla for app text, square corners, ochre at most once per view, and sticky-note tints for events.

The app does **not** use its React bundle (`components/bundle.js`): the components are rewritten in Svelte, following their READMEs. Use tokens (`var(--ink)`, `var(--space-4)`…) rather than raw values. The print reads the same tokens at runtime, so a token change shows up in both.

---

## 7. Deployment and environments

- **Netlify**, deployed automatically from the GitHub `main` branch (public repo). It runs `npm run build` and serves only `dist/` (`netlify.toml`). Node's version is in `.nvmrc`, which GitHub Actions uses too.
- **Releasing:** work on a branch and open a pull request. GitHub runs the tests, Netlify builds a preview (Google log-in doesn't work there: its address isn't an authorized domain), and merging to `main` deploys.
- **Local preview:** `npm install` once, then `npm run dev` (the `planner` entry in `.claude/launch.json`) and http://localhost:5173. `npm run build` followed by `npx vite preview` serves the built app.
- **Firebase** (sync): project setup, authorized domains and the rules are in `firebase/README.md`. Free Spark plan, Firestore in `eur3`. The web config in `src/lib/sync.js` is public by design; never commit a service-account key. When the domain changes, add it to Authentication → Authorized domains. To test sync locally without a project, run the emulators (`firebase/README.md`) and open http://localhost:5173/?emulators; a second origin (http://127.0.0.1:5173/?emulators) acts as a second device.
- **Netlify Functions** (Google Calendar): `netlify/functions/`, bundled by Netlify with `firebase-admin` left as an external module. Only `firebase-admin/firestore` is used: its Auth module pulls in packages that crash on Netlify's older Node runtimes (`ERR_REQUIRE_ESM`), so `verifyIdToken` in `netlify/lib/calendar.mjs` checks Firebase log-in tokens itself with `node:crypto` (Google's published keys, audience, issuer, expiry). `firebase-admin` is pinned to 13.x, which supports Node 18+; the test passes on Node 18, 20 and 24. Environment variables (Netlify site settings, never the repo): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`. Google Cloud setup is in `firebase/README.md`. The Firebase emulators can't imitate Google Calendar: `npm run test:calendar` drives the real functions against the emulators and a fake Google; a real end-to-end test needs a Google account and the Netlify CLI (`netlify dev`, port 8888).
- **Tests:** `npm test` runs the planner's browser tests (`tests/`, Playwright, `npm run test:app`) and the calendar functions' checks (`npm run test:calendar`, starts the Firebase emulators itself). GitHub Actions runs both on every pull request (`.github/workflows/ci.yml`). `tests/planner.js` is the only file that knows the page's markup. The planner's tests run against the built app. Not covered, so verify in a browser:
  - how the printed page looks;
  - sync (emulators): log in on two origins, edit on one and see it on the other, first log-in dialog, log out, delete account.

---

## 8. Where to change things

| To change… | Edit |
|---|---|
| Number of to-dos and priorities, event length, timings, first visible hour, hour keys | `src/lib/config.js` |
| What a key does | `onScheduleKey` and `onEditKey` in `schedule.js`, `onTodoKey` in `todos.js` |
| Time formats | `formatClock` in `time.js` |
| Event colours | `--event-*` in `app.css` and `EVENT_TONES` in `config.js` (keep them in sync) |
| Row height and schedule spacing | `--hour-height`, `--label-width`, `--lane-offset` in `app.css` |
| The printed page | `PAGE` and `buildDaySvg()` in `print.js` |
| The calendar export | `buildIcs()` in `export.js` |
| Saved data shape | `saveDay` and `readSavedDay` in `planner.svelte.js`, plus a migration (see `CLAUDE.md`) and the format test in `tests/days.spec.js` |
| The account menu's texts and items | `AccountMenu.svelte` |
| Google Calendar: what is sent and how | `syncDay`/`desiredEvents` in `netlify/lib/calendar.mjs`; triggers in `src/lib/calendar.js` |
| Sync, log-in, account deletion | `sync.js`; who may read/write what: `firebase/firestore.rules` (then paste into the console) |

---

## 9. Rules (from `CLAUDE.md` and owner decisions)

- The repo is public: no secrets, no `.env`.
- Don't break saved data: keep the `qplan:day:YYYY-MM-DD` and `qplan:settings` format, or migrate.
- Don't add user-facing features that weren't asked for. Offer them instead. Examples already rejected: dark mode, a keyboard-driven date picker.
- Keep the app static and small: Svelte and Vite, no SvelteKit, no TypeScript, and no other runtime dependencies in the browser except Google's (the Firebase SDK, only for people who log in, and Google Identity Services, only when connecting Google Calendar). Server code lives only in `netlify/functions/`.
