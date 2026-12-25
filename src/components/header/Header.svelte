<script>
  import AccountMenu from './AccountMenu.svelte';
  import DatePicker from './DatePicker.svelte';
  import Icon from '../Icon.svelte';
  import { IS_MAC, PHONE_LAYOUT } from '../../lib/config.js';
  import { showDay } from '../../lib/days.js';
  import { exportEvents } from '../../lib/export.js';
  import { planner } from '../../lib/planner.svelte.js';
  import { printDay } from '../../lib/print.js';
  import { addDays } from '../../lib/time.js';

  // Phones: Export and Print are in a menu. On wider screens they are always in the header.
  let menuOpen = $state(false);
  let menu;
  let menuToggle;

  const hasEvents = $derived(planner.events.some((e) => e.name.trim()));
  const closeMenu = () => { menuOpen = false; };

  $effect(() => {
    PHONE_LAYOUT.addEventListener('change', closeMenu);
    return () => PHONE_LAYOUT.removeEventListener('change', closeMenu);
  });

  function onpointerdown(e) {
    if (menuOpen && !menu.contains(e.target) && !menuToggle.contains(e.target)) closeMenu();
  }

  function pick(action) {
    closeMenu();
    action();
  }
</script>

<svelte:document {onpointerdown} onkeydown={(e) => { if (e.key === 'Escape') closeMenu(); }} />

<header class="page-header">
  <div class="day-nav">
    <button class="btn btn--ghost btn--icon" type="button" aria-label="Previous day" onclick={() => showDay(addDays(planner.date, -1))}>
      <Icon name="left" />
    </button>
    <DatePicker />
    <button class="btn btn--ghost btn--icon" type="button" aria-label="Next day" onclick={() => showDay(addDays(planner.date, 1))}>
      <Icon name="right" />
    </button>
  </div>

  <img class="brand" src="/logos/1-q-tick.svg" alt="QPlan" width="110" height="40">

  <div class="header-actions">
    <AccountMenu />
    <button
      class="btn btn--ghost btn--icon menu-toggle"
      type="button"
      aria-label="Menu"
      aria-expanded={menuOpen}
      aria-controls="header-menu"
      bind:this={menuToggle}
      onclick={() => { menuOpen = !menuOpen; }}
    >
      <Icon name="menu" />
    </button>
    <div id="header-menu" class={['header-menu', { 'is-open': menuOpen }]} bind:this={menu}>
      <button class="btn btn--quiet" type="button" title="Download this day's events as a calendar file (.ics)" disabled={!hasEvents} onclick={() => pick(exportEvents)}>
        Export events
      </button>
      <button class="btn btn--quiet" type="button" title="Export the day as an A4 PNG" onclick={() => pick(printDay)}>
        Print <span class="btn-shortcut sans-time">{IS_MAC ? '⌘P' : 'Ctrl+P'}</span>
      </button>
    </div>
  </div>
</header>

<style>
  /* ‹ date › on the left, the logo centred, actions on the right */
  .page-header {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: var(--space-4);
    max-width: var(--page-max-width);
    margin: 0 auto;
    padding: var(--space-8) var(--space-8) 0;
  }
  .day-nav {
    position: relative;
    justify-self: start;
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin-left: calc(-1 * var(--space-2));
  }
  .brand { display: block; height: 40px; width: auto; }
  .header-actions { position: relative; justify-self: end; display: flex; align-items: center; gap: var(--space-3); }
  .header-menu { display: contents; }
  .header-actions .menu-toggle { display: none; }
  .btn-shortcut { color: var(--ink-muted); }

  @media (min-width: 721px) { .page-header { width: 100%; } }

  /* Too narrow for three columns: logo on top, then the date, then the actions */
  @media (max-width: 860px) {
    .page-header { grid-template-columns: 1fr; justify-items: start; }
    .brand { order: -1; }
    .header-actions { justify-self: start; }
  }

  /* Phones: the logo, then the avatar and the menu button on the right; the date below.
     Pinned to the top: it never moves, whichever sheet is open and however far the page scrolls. */
  @media (max-width: 720px) {
    .page-header {
      grid-template-columns: 1fr auto;
      grid-template-areas: "brand actions" "nav nav";
      grid-template-rows: 40px 1fr;
      row-gap: var(--space-1);
      position: sticky;
      top: 0;
      height: var(--phone-header-height);
      z-index: 6;   /* its menus open over the schedule's title and the bottom switch */
      padding: var(--space-3) var(--space-4) 0;
      background: var(--paper);
    }
    .brand { grid-area: brand; }
    .day-nav { grid-area: nav; }
    .header-actions { grid-area: actions; justify-self: end; gap: var(--space-1); }
    .header-actions .menu-toggle { display: inline-flex; }

    .header-menu {
      display: none;
      position: absolute;
      top: calc(100% + var(--space-2));
      right: 0;
      z-index: 10;
      flex-direction: column;
      min-width: 240px;
      padding: var(--space-2) 0;
      background: var(--paper-sheet);
      border-radius: var(--radius-0);
      box-shadow: var(--shadow-sheet);
    }
    .header-menu.is-open { display: flex; }
    .header-menu .btn {
      width: 100%;
      height: 44px;
      padding: 0 var(--space-4);
      justify-content: flex-start;
      border-color: transparent;
      border-radius: 0;
      font: 400 15px/22px var(--font-sans);
    }
    .header-menu .btn:focus-visible { outline-offset: -2px; }
    .btn-shortcut { display: none; }
  }
</style>
