<script>
  import EventBlock from './EventBlock.svelte';
  import Segmented from '../Segmented.svelte';
  import { QUARTERS } from '../../lib/config.js';
  import { planner, setTimeFormat, settings } from '../../lib/planner.svelte.js';
  import { onScheduleKey, setCursor, tapAt } from '../../lib/schedule.js';
  import { formatClock, formatQuarter, isSameDay } from '../../lib/time.js';

  let rows;
  let lastPointerType = 'mouse';

  const now = $derived(planner.now);
  const minutesNow = $derived(now.getHours() * 60 + now.getMinutes());

  $effect(() => {
    const timer = setInterval(() => { planner.now = new Date(); }, 30 * 1000);
    return () => clearInterval(timer);
  });

  const topAt = (q) => `calc(var(--row-height) * ${q})`;

  function onclick(e) {
    if (e.target.closest('.event-button, .event-input')) return;
    const box = rows.getBoundingClientRect();
    const rowHeight = rows.firstElementChild.getBoundingClientRect().height;
    const q = Math.floor((e.clientY - box.top) / rowHeight);
    if (lastPointerType === 'touch') tapAt(q);
    else setCursor(q);
  }
</script>

<section class="schedule-section" aria-labelledby="schedule-title">
  <div class="paper schedule-sheet">
    <div class="sheet-head">
      <h2 id="schedule-title" class="sheet-title hand-title">Schedule</h2>
      <Segmented
        label="Time format"
        options={{ '12h': 'am/pm', '24h': '24h' }}
        value={settings.timeFormat}
        onselect={setTimeFormat}
      />
    </div>
    <!-- The whole schedule is one keyboard control: see onScheduleKey -->
    <!-- svelte-ignore a11y_no_static_element_interactions, a11y_no_noninteractive_tabindex, a11y_click_events_have_key_events -->
    <div
      id="schedule"
      class="schedule"
      tabindex="0"
      aria-label="Hourly schedule"
      onkeydown={onScheduleKey}
      onpointerdown={(e) => { lastPointerType = e.pointerType; }}
    >
      <div class="rows" bind:this={rows} {onclick}>
        {#each { length: QUARTERS }, q}
          <div class={['row', { 'is-hour': q % 4 === 0, 'is-half': q % 4 === 2 }]}>
            {#if q % 4 === 0}
              <span class="row-label sans-time">{formatQuarter(q, settings.timeFormat)}</span>
            {/if}
          </div>
        {/each}
        <span class="row-label row-label-end sans-time">{formatQuarter(QUARTERS, settings.timeFormat)}</span>
        <div class="layer">
          <div class="now-line" hidden={!isSameDay(planner.date, now)} style:top={topAt(minutesNow / 15)}>
            <span class="sans-time">{formatClock(now.getHours(), now.getMinutes(), settings.timeFormat)}</span>
          </div>
          <!-- While editing, the event's own outline shows the range; a cursor on top would double the border. -->
          <div class={['cursor', { 'is-hidden': planner.editingId !== null }]} style:top={topAt(planner.cursor)}></div>
          <!-- Event ids repeat across days, so another day starts with new elements. -->
          {#key planner.date}
            {#each planner.events as event (event.id)}
              <EventBlock {event} top={topAt(event.start)} />
            {/each}
          {/key}
        </div>
      </div>
    </div>
  </div>
  <p class="hint sans-label">
    <kbd>0</kbd>–<kbd>9</kbd> jump to hour, twice for +12h · <kbd>-</kbd> 10 · <kbd>=</kbd> 11 ·
    <kbd>↑</kbd><kbd>↓</kbd> 15 min · type to add · <kbd>↓</kbd> extend · <kbd>Enter</kbd> finish ·
    <kbd>Delete</kbd> twice to remove
  </p>
</section>

<style>
  .sheet-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-4);
  }

  .schedule { outline: none; }

  .rows {
    position: relative;
    margin: var(--space-2) 0;
    border-bottom: 1px solid var(--rule);      /* the closing 00:00 line */
  }

  /* Hour: solid line across the gutter. Half hour: dashed. Quarter: faint dots. */
  .row { position: relative; height: var(--row-height); }
  .row::after {
    content: "";
    position: absolute;
    top: 0;
    left: var(--lane-offset);
    right: 0;
    border-top: 1px dotted color-mix(in srgb, var(--rule) 70%, transparent);
  }
  .row.is-half::after { border-top: 1px dashed var(--rule); }
  .row.is-hour::after { left: 0; border-top: 1px solid var(--rule); }

  /* Labels are knocked out of the hour line */
  .row-label {
    position: absolute;
    top: -8px;
    left: 0;
    z-index: 1;
    padding-right: var(--space-2);
    background: var(--paper-sheet);
    color: var(--ink-muted);
    font-variant-numeric: tabular-nums;
    pointer-events: none;
  }
  .row-label-end { top: auto; bottom: -8px; }

  .layer {
    position: absolute;
    top: 0;
    bottom: 0;
    left: var(--lane-offset);
    right: 0;
    pointer-events: none;
  }

  .cursor {
    position: absolute;
    left: 0;
    right: 0;
    height: var(--row-height);
    z-index: 2;
    border: 2px solid var(--focus);
    background: color-mix(in srgb, var(--focus) 8%, transparent);
    opacity: 0.35;
    scroll-margin-block: calc(var(--row-height) * 4);
  }
  .schedule:focus-within .cursor { opacity: 1; }
  .cursor.is-hidden { visibility: hidden; }   /* still has a position, so scrolling to it works */

  .now-line {
    position: absolute;
    left: -8px;
    right: 0;
    z-index: 3;
    height: 0;
    border-top: 1.5px solid var(--pencil);
  }
  .now-line[hidden] { display: none; }
  .now-line span {
    position: absolute;
    right: 0;
    top: -18px;
    padding-left: var(--space-1);
    background: var(--paper-sheet);
    color: var(--pencil);
  }

  /* Desktop: the schedule scrolls inside its sheet */
  @media (min-width: 721px) {
    .schedule-section { display: flex; flex-direction: column; min-height: 0; }
    .schedule-sheet { flex: 1; min-height: 0; display: flex; flex-direction: column; padding-bottom: var(--space-2); }
    .schedule { flex: 1; min-height: 0; overflow-y: auto; }
  }

  /* Phones: the title and time format stay pinned under the To do | Schedule switch */
  @media (max-width: 720px) {
    .sheet-head {
      position: sticky;
      top: var(--view-switch-height);
      z-index: 4;
      margin: 0 calc(-1 * var(--space-6));
      padding: 0 var(--space-6) var(--space-2);
      background: var(--paper-sheet);
    }
  }
</style>
