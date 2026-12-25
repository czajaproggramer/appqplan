<!-- The avatar and its menu: everything about the account lives here -->
<script>
  import Icon from '../Icon.svelte';
  import { account, calendar } from '../../lib/account.svelte.js';
  import { connectCalendar, disconnectCalendar, prepareCalendar } from '../../lib/calendar.js';
  import { deleteAccount, loadFirebase, logIn, logOut } from '../../lib/sync.js';

  const CALENDAR_NOTES = {
    connected: 'Google Calendar connected: your blocks show in the QPlan calendar.',
    reconnect: 'Google stopped accepting QPlan\'s access.',
    removed: 'The QPlan calendar was deleted in Google.',
  };

  let root;

  const calendarNote = $derived(calendar.message || (account.loggedIn && CALENDAR_NOTES[calendar.status]));
  const connectLabel = $derived(
    calendar.connecting ? 'Connecting Google Calendar…'
      : calendar.status === 'reconnect' ? 'Reconnect Google Calendar'
        : 'Connect to Google Calendar',
  );

  // Firebase is fetched as soon as the avatar is approached, so the sign-in pop-up opens right
  // on the "Log in" click (browsers block pop-ups opened too long after it).
  const prepareLogIn = () => { loadFirebase().catch(() => {}); };

  function toggle() {
    account.menuOpen = !account.menuOpen;
    prepareCalendar();
  }

  function pick(action) {
    account.menuOpen = false;
    action();
  }

  function onpointerdown(e) {
    if (account.menuOpen && !root.contains(e.target)) account.menuOpen = false;
  }
</script>

<svelte:document {onpointerdown} onkeydown={(e) => { if (e.key === 'Escape') account.menuOpen = false; }} />

<div class="account" bind:this={root}>
  <button
    class="btn btn--ghost btn--icon account-button"
    type="button"
    aria-label="Account"
    aria-haspopup="true"
    aria-expanded={account.menuOpen}
    aria-controls="account-menu"
    onpointerenter={prepareLogIn}
    onfocus={prepareLogIn}
    ontouchstart={prepareLogIn}
    onclick={toggle}
  >
    <Icon name="avatar" />
  </button>

  <div id="account-menu" class="account-menu" hidden={!account.menuOpen}>
    {#if account.loggedIn}
      <div class="account-info">
        <p class="account-email sans-label">{account.email}</p>
        <p class="sync-status sans-label" data-status={account.status}>
          <span class="sync-dot" aria-hidden="true"></span><span>{account.status === 'connecting' ? 'syncing' : account.status}</span>
        </p>
      </div>
      {#if calendar.status !== 'connected'}
        <button class="menu-item sans-body" type="button" aria-disabled={calendar.busy} onclick={connectCalendar}>{connectLabel}</button>
      {/if}
    {:else}
      <button class="menu-item sans-body" type="button" onclick={() => pick(logIn)}>Log in with Google</button>
    {/if}
    {#if calendarNote}
      <p class="menu-note sans-label">{calendarNote}</p>
    {/if}
    {#if account.loggedIn}
      {#if calendar.status === 'connected' || calendar.status === 'reconnect'}
        <button class="menu-item sans-body" type="button" onclick={() => pick(disconnectCalendar)}>Disconnect Google Calendar…</button>
      {/if}
      <button class="menu-item sans-body" type="button" onclick={() => pick(logOut)}>Log out</button>
      <button class="menu-item menu-item--danger sans-body" type="button" onclick={() => pick(deleteAccount)}>Delete account…</button>
    {/if}
  </div>
</div>

<style>
  .account { position: relative; display: flex; }

  .account-button { width: 40px; height: 40px; border: 0; color: var(--ink); }   /* as tall as Export and Print */
  .account-button :global(svg) { width: 100%; height: 100%; }
  .account-button :global(path) { stroke-width: 0.8; }   /* 1.6px at this size, like the buttons' borders */
  .account-button[aria-expanded="true"] { background: var(--paper-sunk); }

  .account-menu {
    position: absolute;
    top: calc(100% + var(--space-2));
    right: 0;
    z-index: 10;
    min-width: min(290px, calc(100vw - 2 * var(--space-4)));
    padding: var(--space-2) 0;
    background: var(--paper-sheet);
    border-radius: var(--radius-0);
    box-shadow: var(--shadow-sheet);
  }
  .account-menu[hidden] { display: none; }
  .account-info {
    margin-bottom: var(--space-2);
    padding-bottom: var(--space-2);
    border-bottom: 1px solid var(--rule);
  }
  .account-email {
    margin: 0;
    padding: var(--space-1) var(--space-4);
    color: var(--ink-muted);
    overflow-wrap: anywhere;
  }

  .sync-status {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    padding: 0 var(--space-4);
    color: var(--ink-muted);
  }
  /* Synced: green, breathing slowly. Offline or connecting: grey and still. */
  .sync-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--line);
  }
  .sync-status[data-status="synced"] .sync-dot {
    background: var(--status-synced);
    animation: sync-breathe 2.8s ease-in-out infinite;
  }
  @keyframes sync-breathe { 50% { opacity: 0.3; } }
  @media (prefers-reduced-motion: reduce) { .sync-status[data-status="synced"] .sync-dot { animation: none; } }

  .menu-item {
    display: block;
    width: 100%;
    padding: var(--space-2) var(--space-4);
    border: 0;
    background: none;
    color: var(--ink);
    text-align: left;
    cursor: pointer;
  }
  .menu-item:hover { background: var(--paper-sunk); }
  .menu-item:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; }
  .menu-item--danger { color: var(--danger); }
  .menu-item[aria-disabled="true"] { color: var(--ink-muted); cursor: default; }
  .menu-item[aria-disabled="true"]:hover { background: none; }
  .menu-note {
    margin: 0;
    padding: 0 var(--space-4) var(--space-2);
    color: var(--ink-muted);
  }

  /* The avatar sits on the left here */
  @media (max-width: 860px) { .account-menu { left: 0; } }

  @media (max-width: 720px) {
    .account-button { width: 36px; height: 36px; }   /* matches the menu button */
    .account-button :global(svg) { width: 28px; height: 28px; }
    .account-button :global(path) { stroke-width: 1.15; }
    /* Line the menu up with the header's right edge, not the avatar's, so it fits on screen */
    .account { position: static; }
    .account-menu { right: 0; left: auto; max-width: calc(100vw - 2 * var(--space-4)); }
    .menu-item { height: 44px; }
  }
</style>
