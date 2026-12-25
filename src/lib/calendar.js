// Google Calendar — sends QPlan blocks one way to a "QPlan" calendar in the person's Google
// account (the one they log in with), through the Netlify Functions in netlify/functions/.
// The server reads the days from Firestore itself; this file only connects, says "something
// changed" and disconnects. Connecting uses Google's own pop-up (Google Identity Services,
// loaded on demand). Setup: firebase/README.md.
import { account, askDialog, calendar } from './account.svelte.js';
import { calendarHooks, currentUser } from './sync.js';
import { addDays, dayKey } from './time.js';

// The "QPlan Calendar" web client (public by design; the secret lives only in Netlify).
// firebase/README.md "Google Calendar sync" step 3.
const GOOGLE_CLIENT_ID = '767476665721-q7c1d60jtv17a9oacg7i3o66hnrqt0d0.apps.googleusercontent.com';
const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';
const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.app.created';
const CALENDAR_SYNC_DELAY_MS = 4000;   // waits for a pause in editing
const HEAL_DAYS = 8;                   // today and the next week are re-checked once per page load
const MAX_SYNC_ROUNDS = 20;            // each function call works for about 7 s

let syncAgain = false;     // a day was saved while busy: sync again afterwards
let syncTimer = null;
let healed = false;        // this page load already re-checked the coming days
let googleScript = null;

const CONNECT_ERRORS = {
  'wrong-account': () => `Pick the Google account you log in with (${currentUser?.email || 'the same one'}).`,
  'scope-missing': () => 'QPlan needs permission to manage its own calendar. Try again and leave that box ticked.',
  retry: () => 'Google needs one more try. Click Connect again.',
};

/* ---------- Talking to the functions ---------- */
async function callCalendar(name, body) {
  const token = await currentUser.getIdToken();
  const res = await fetch(`/.netlify/functions/${name}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`QPlan calendar: ${name} ${res.status}`), { code: data.error });
  return data;
}

const comingDays = () => Array.from({ length: HEAL_DAYS }, (_, i) => dayKey(addDays(new Date(), i)));

// Asks the server to send whatever changed. Calls again while it says there's more.
async function syncCalendar() {
  clearTimeout(syncTimer);
  if (calendar.status !== 'connected' || !currentUser) return;
  if (calendar.busy) {
    syncAgain = true;
    return;
  }
  calendar.busy = true;
  try {
    let heal = healed ? [] : comingDays();
    healed = true;
    for (let round = 0; round < MAX_SYNC_ROUNDS; round++) {
      const reply = await callCalendar('calendar-sync', { heal });
      heal = [];
      if (!reply.more) break;
    }
  } catch (error) {
    console.error(error);   // the server keeps track of what's unsent; the next save retries
  }
  calendar.busy = false;
  if (syncAgain) {
    syncAgain = false;
    scheduleCalendarSync();
  }
}

function scheduleCalendarSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncCalendar, CALENDAR_SYNC_DELAY_MS);
}

/* ---------- Connecting ---------- */
function loadGoogleScript() {
  googleScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => {
      googleScript = null;
      reject(new Error('Google Identity Services did not load'));
    };
    document.head.append(script);
  });
  return googleScript;
}

// First a dialog saying edits made in Google are undone (not when reconnecting), then
// Google's pop-up. The pop-up must open right on a click (Connect, or the dialog's
// Continue), so Google's script is loaded when the account menu opens. If it still isn't
// there, this click loads it and the next one connects.
export async function connectCalendar() {
  if (calendar.busy || !currentUser) return;
  if (!window.google?.accounts?.oauth2) {
    calendar.message = 'Loading Google… click again in a moment.';
    loadGoogleScript().then(
      () => { calendar.message = ''; },
      () => { calendar.message = 'Couldn\'t reach Google. Check your connection.'; },
    );
    return;
  }
  calendar.message = '';
  if (calendar.status !== 'reconnect') {
    account.menuOpen = false;
    if (await askDialog('calendar-connect-dialog') !== 'connect') return;
  }
  window.google.accounts.oauth2.initCodeClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: `openid email ${CALENDAR_SCOPE}`,
    ux_mode: 'popup',
    login_hint: currentUser.email || undefined,
    select_account: false,
    callback: (response) => {
      if (response.code) finishConnecting(response.code);
      else if (response.error !== 'access_denied') showCalendarError();
    },
    error_callback: () => {},   // pop-up closed or blocked: nothing to report
  }).requestCode();
}

async function finishConnecting(code) {
  calendar.busy = true;
  calendar.connecting = true;
  try {
    let reply = await callCalendar('calendar-connect', {
      code,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      today: dayKey(new Date()),
    });
    healed = true;   // connecting sends today onward anyway
    for (let round = 0; reply.more && round < MAX_SYNC_ROUNDS; round++) reply = await callCalendar('calendar-sync', {});
  } catch (error) {
    showCalendarError(error.code);
  }
  calendar.busy = false;
  calendar.connecting = false;
}

function showCalendarError(code) {
  calendar.message = CONNECT_ERRORS[code]?.() || 'Couldn\'t connect Google Calendar. Try again.';
}

/* ---------- Disconnecting ---------- */
export async function disconnectCalendar() {
  const choice = await askDialog('calendar-dialog');
  if (choice !== 'delete' && choice !== 'keep') return;
  calendar.busy = true;
  try {
    await callCalendar('calendar-disconnect', { deleteCalendar: choice === 'delete' });
    calendar.message = '';
  } catch (error) {
    console.error(error);
    calendar.message = 'Couldn\'t disconnect Google Calendar. Try again.';
  }
  calendar.busy = false;
}

/* ---------- Connections to the account ---------- */
// Google's script is fetched when the account menu opens, so its pop-up can open right on
// the Connect click.
export function prepareCalendar() {
  if (account.loggedIn && calendar.status !== 'connected') loadGoogleScript().catch(() => {});
}

// Called once at startup.
export function startCalendar() {
  calendarHooks.statusChanged = (link) => {
    const wasConnected = calendar.status === 'connected';
    calendar.status = link?.status ?? null;
    if (calendar.status === 'connected' && !wasConnected) syncCalendar();
  };
  calendarHooks.daySaved = () => {
    if (calendar.status === 'connected') scheduleCalendarSync();
  };
  calendarHooks.loggedInChanged = (loggedIn) => {
    if (loggedIn) return;
    calendar.status = null;
    healed = false;
  };
  // Deleting the account first ends the calendar link, so no Google access is left behind.
  calendarHooks.beforeAccountDelete = async () => {
    if (calendar.status !== 'connected' && calendar.status !== 'reconnect') return;
    await callCalendar('calendar-disconnect', { deleteCalendar: calendar.deleteWithAccount });
  };
}
