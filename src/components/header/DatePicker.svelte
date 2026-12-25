<!-- The date, and the month calendar it opens. Mouse only, by decision: click a day to open
     it. Esc or a click outside closes the calendar. -->
<script>
  import Icon from '../Icon.svelte';
  import { showDay } from '../../lib/days.js';
  import { planner } from '../../lib/planner.svelte.js';
  import { hasPlans } from '../../lib/storage.js';
  import { addDays, formatDate, isSameDay } from '../../lib/time.js';

  const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });

  let open = $state(false);
  let month = $state();   // first day of the month shown
  let picker = $state();
  let dateButton;

  // Six Monday-first weeks, so the calendar never changes height.
  const days = $derived.by(() => {
    if (!open) return [];
    const offset = (month.getDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, i) => addDays(month, i - offset));
  });

  function toggle() {
    month = new Date(planner.date.getFullYear(), planner.date.getMonth(), 1);
    open = !open;
  }

  function changeMonth(delta) {
    month = new Date(month.getFullYear(), month.getMonth() + delta, 1);
  }

  function pick(day) {
    open = false;
    showDay(day);
  }

  function onmousedown(e) {
    if (open && !picker.contains(e.target) && !dateButton.contains(e.target)) open = false;
  }
</script>

<svelte:document {onmousedown} onkeydown={(e) => { if (e.key === 'Escape') open = false; }} />

<h1 class="date">
  <button class="date-button sans-body" type="button" aria-haspopup="dialog" aria-expanded={open} bind:this={dateButton} onclick={toggle}>
    {formatDate(planner.date)}
  </button>
</h1>

{#if open}
  <div class="picker" role="dialog" aria-label="Choose a day" bind:this={picker}>
    <div class="picker-head">
      <button class="btn btn--ghost btn--icon" type="button" aria-label="Previous month" onclick={() => changeMonth(-1)}>
        <Icon name="left" />
      </button>
      <span class="hand-task">{monthFormat.format(month)}</span>
      <button class="btn btn--ghost btn--icon" type="button" aria-label="Next month" onclick={() => changeMonth(1)}>
        <Icon name="right" />
      </button>
    </div>
    <div class="picker-weekdays sans-time" aria-hidden="true">
      {#each 'MTWTFSS' as letter}<span>{letter}</span>{/each}
    </div>
    <div class="picker-days">
      {#each days as day}
        <button
          type="button"
          class={['picker-day', {
            'is-outside': day.getMonth() !== month.getMonth(),
            'is-today': isSameDay(day, planner.now),
            'is-selected': isSameDay(day, planner.date),
            'has-plans': hasPlans(day),
          }]}
          aria-label={formatDate(day)}
          onclick={() => pick(day)}
        >{day.getDate()}</button>
      {/each}
    </div>
  </div>
{/if}

<style>
  .date { margin: 0; font: inherit; }
  .date-button {
    padding: var(--space-2);
    border: 0;
    border-radius: var(--radius-1);
    background: none;
    color: var(--ink-muted);
    cursor: pointer;
    transition: background-color .12s, color .12s;
  }
  .date-button:hover,
  .date-button[aria-expanded="true"] { background: var(--paper-sunk); color: var(--ink); }
  .date-button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }

  .picker {
    position: absolute;
    top: calc(100% + var(--space-2));
    left: 0;
    z-index: 10;
    width: 296px;
    max-width: calc(100vw - 2 * var(--space-4));
    padding: var(--space-3) var(--space-4) var(--space-4);
    background: var(--paper-sheet);
    border-radius: var(--radius-0);
    box-shadow: var(--shadow-sheet);
  }
  .picker-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-2);
  }
  .picker-weekdays,
  .picker-days { display: grid; grid-template-columns: repeat(7, 1fr); }
  .picker-weekdays span { padding: var(--space-1) 0; text-align: center; color: var(--ink-muted); }
  .picker-day {
    position: relative;
    height: 36px;
    border: 1.5px solid transparent;
    border-radius: var(--radius-1);
    background: none;
    color: var(--ink);
    font: 400 15px/22px var(--font-sans);
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: background-color .12s;
  }
  .picker-day:hover { background: var(--paper-sunk); }
  .picker-day.is-outside { color: var(--ink-faint); }
  .picker-day.is-selected { border-color: var(--ink); }
  .picker-day.is-today,
  .picker-day.is-today:hover { background: var(--ochre); color: var(--on-ochre); }   /* Ruled: ochre marks today */
  .picker-day:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  /* A day with saved plans */
  .picker-day.has-plans::after {
    content: "";
    position: absolute;
    left: 50%;
    bottom: 3px;
    width: 4px;
    height: 4px;
    margin-left: -2px;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.6;
  }
</style>
