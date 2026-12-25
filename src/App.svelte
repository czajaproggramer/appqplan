<script>
  import Header from './components/header/Header.svelte';
  import Segmented from './components/Segmented.svelte';
  import TodoList from './components/todos/TodoList.svelte';
  import Schedule from './components/schedule/Schedule.svelte';
  import MergeDialog from './components/dialogs/MergeDialog.svelte';
  import DeleteAccountDialog from './components/dialogs/DeleteAccountDialog.svelte';
  import CalendarConnectDialog from './components/dialogs/CalendarConnectDialog.svelte';
  import CalendarDisconnectDialog from './components/dialogs/CalendarDisconnectDialog.svelte';
  import { printDay } from './lib/print.js';
  import { onScheduleKey } from './lib/schedule.js';
  import { focusSchedule, scrollToCursor } from './lib/view.js';

  let view = $state('todo');   // phones show one sheet at a time: 'todo' | 'schedule'

  function showView(next) {
    view = next;
    if (view === 'schedule') scrollToCursor('center');   // now on today, 06:00 on other days
    else window.scrollTo({ top: 0 });
  }

  // Cmd/Ctrl+P exports the PNG instead of the browser's print dialog. In the capture phase,
  // so it also works while typing in an event or a to-do.
  function onPrintKey(e) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'p') return;
    e.preventDefault();
    e.stopPropagation();
    printDay();
  }

  // Nothing focused? Keys go to the schedule, so you can just start typing.
  function onStrayKey(e) {
    if (document.activeElement && document.activeElement !== document.body) return;
    if (e.metaKey || e.ctrlKey || e.key === 'Tab') return;
    focusSchedule();
    onScheduleKey(e);
  }
</script>

<svelte:window onkeydowncapture={onPrintKey} />
<svelte:document onkeydown={onStrayKey} />

<Header />

<main class="page" data-view={view}>
  <TodoList />
  <Schedule />
</main>

<footer class="page-footer">
  <install class="install" manifest="manifest.json"></install>
</footer>

<!-- Phones only, at the bottom of the screen -->
<div class="view-switch">
  <Segmented label="Show" options={{ todo: 'To do', schedule: 'Schedule' }} value={view} onselect={showView} />
</div>

<MergeDialog />
<DeleteAccountDialog />
<CalendarConnectDialog />
<CalendarDisconnectDialog />

<style>
  .page {
    display: grid;
    grid-template-columns: minmax(0, var(--todo-width)) minmax(0, 1fr);
    gap: var(--space-12);
    align-items: start;
    max-width: var(--page-max-width);
    margin: 0 auto;
    padding: var(--space-8);
  }

  .page-footer {
    width: 100%;
    max-width: var(--page-max-width);
    margin: 0 auto;
    padding: 0 var(--space-8) var(--space-6);
  }
  .install { background: var(--ink); color: white; font-family: var(--font-sans); font-size: 12px; }

  .view-switch { display: none; }

  /* Desktop: the page fits the viewport, the schedule scrolls inside its sheet */
  @media (min-width: 721px) {
    .page {
      flex: 1;
      min-height: 0;
      width: 100%;
      grid-template-rows: minmax(0, 1fr);
      align-items: stretch;
    }
    .install { display: none; }
  }

  /* Phones: one sheet at a time, and the whole page scrolls */
  @media (max-width: 720px) {
    .page {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-8);
      padding: var(--space-4) var(--space-4) var(--space-8);
    }
    .page[data-view="todo"] :global(.schedule-section),
    .page[data-view="schedule"] :global(.todo-section) { display: none; }

    /* Always at the bottom of the screen; body leaves room for it (app.css) */
    .view-switch {
      display: block;
      position: fixed;
      inset: auto 0 0;
      z-index: 5;
      height: var(--view-switch-height);
      padding: var(--space-3) var(--space-4);
      border-top: 1px solid var(--line);
      background: var(--paper);
    }
    .view-switch :global(.segmented) { display: flex; margin: 0; }
    .view-switch :global(.segmented button) { flex: 1; padding: var(--space-2); font-size: 15px; line-height: 22px; }
    /* The main navigation on phones, so the open sheet is marked clearly */
    .view-switch :global(.segmented button[aria-pressed="true"]) { background: var(--ink); color: var(--paper-sheet); }
  }
</style>
