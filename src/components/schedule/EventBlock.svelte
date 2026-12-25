<!-- One event: a sticky note that turns into an input while its name is being typed -->
<script>
  import Icon from '../Icon.svelte';
  import { planner, settings } from '../../lib/planner.svelte.js';
  import { commitEdit, deleteEvent, onEditKey, renameEvent, resizeEditing, startEdit } from '../../lib/schedule.js';
  import { formatRange } from '../../lib/time.js';
  import { focusSchedule } from '../../lib/view.js';

  let { event, top } = $props();
  let input;

  const quarters = $derived(event.end - event.start);
  const isEditing = $derived(planner.editingId === event.id);

  $effect(() => {
    if (!isEditing) return;
    input.focus({ preventScroll: true });
    input.setSelectionRange(input.value.length, input.value.length);
  });

  const keepFocus = (e) => e.preventDefault();   // the buttons must not steal it from the input

  function resize(e, delta) {
    e.stopPropagation();
    resizeEditing(delta);
  }

  function remove(e) {
    e.stopPropagation();
    deleteEvent(event.id);
    focusSchedule();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions (Enter in the schedule does the same) -->
<div
  class={['event', {
    'is-short': quarters <= 2,
    'is-single': quarters === 1,
    'is-editing': isEditing,
    'is-pending-delete': planner.pendingDeleteId === event.id,
  }]}
  data-tone={event.tone}
  style:top
  style:height="calc(var(--row-height) * {quarters} - 3px)"
  ondblclick={() => { if (!isEditing) startEdit(event.id); }}
>
  <span class="event-name">{event.name}</span>
  <input
    class="event-input"
    type="text"
    spellcheck="false"
    autocomplete="off"
    bind:this={input}
    value={event.name}
    oninput={(e) => renameEvent(event, e.currentTarget.value)}
    onkeydown={onEditKey}
    onblur={() => { if (isEditing) commitEdit(); }}
  >
  <span class="event-time">{formatRange(event.start, event.end, settings.timeFormat)}</span>
  <span class="event-confirm">Press delete again</span>
  <span class="event-actions">
    <button class="event-button event-resize" type="button" aria-label="Shorten" onmousedown={keepFocus} onclick={(e) => resize(e, -1)}>
      <Icon name="minus" size={16} />
    </button>
    <button class="event-button event-resize" type="button" aria-label="Extend" onmousedown={keepFocus} onclick={(e) => resize(e, 1)}>
      <Icon name="plus" size={16} />
    </button>
    <button class="event-button" type="button" aria-label="Delete event" onmousedown={keepFocus} onclick={remove}>
      <Icon name="trash" size={16} />
    </button>
  </span>
</div>

<style>
  .event {
    position: absolute;
    left: 0;
    right: 0;
    z-index: 1;
    margin-top: 2px;
    padding: var(--space-1) var(--space-3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--radius-0);
    background: var(--event-peach);
    pointer-events: auto;
    cursor: default;
  }
  .event[data-tone="sage"] { background: var(--event-sage); }
  .event[data-tone="rose"] { background: var(--event-rose); }
  .event[data-tone="sky"] { background: var(--event-sky); }
  /* 30 min or less: title and time on one line */
  .event.is-short { flex-direction: row; align-items: baseline; gap: var(--space-2); padding-top: 2px; }
  .event.is-single { align-items: center; padding-top: 0; padding-bottom: 0; }

  .event.is-editing { outline: 2px solid var(--focus); outline-offset: 1px; }

  .event-name,
  .event-input {
    min-width: 0;
    font: 400 17px/22px var(--font-hand);
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .event-input {
    display: none;
    width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    outline: none;
  }
  /* Grow with the text, so the time keeps following the title while typing */
  .is-short .event-input { flex: 0 1 auto; field-sizing: content; min-width: 1ch; }
  .is-editing .event-name { display: none; }
  .is-editing .event-input { display: block; }

  .event-time,
  .event-confirm {
    font: 500 12px/16px var(--font-sans);
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
    color: var(--ink-muted);
    white-space: nowrap;
  }
  .event-confirm { display: none; }

  /* First Delete crosses the note out; the second one removes it */
  .event.is-pending-delete { background: var(--paper-sunk); }
  .is-pending-delete .event-name { color: var(--ink-faint); text-decoration: line-through; }
  .is-pending-delete .event-time { display: none; }
  .is-pending-delete .event-confirm { display: inline; }

  .event-actions {
    position: absolute;
    top: 0;
    right: var(--space-1);
    height: calc(var(--row-height) - 3px);
    display: none;
    align-items: center;
    gap: 2px;
    background: inherit;
  }
  .event:hover .event-actions { display: flex; }

  .event-button {
    display: flex;
    padding: 0 2px;
    border: 0;
    border-radius: var(--radius-1);
    background: none;
    color: var(--ink-muted);
    cursor: pointer;
    transition: color .12s;
  }
  .event-button:hover { color: var(--ink); }
  .event-button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }

  /* Extend and shorten — only on touch devices, since there are no arrow keys */
  .event-button.event-resize { display: none; }
  @media (hover: none) {
    .event-actions { display: flex; }
    .is-editing .event-button.event-resize { display: flex; }
  }
</style>
