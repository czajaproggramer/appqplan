<script>
  import { PRIORITY_TODOS } from '../../lib/config.js';
  import { CHECK_BOX, CHECK_TICK } from '../../lib/icons.js';
  import { onTodoKey, setTodoDone, setTodoText } from '../../lib/todos.js';

  let { todo, index } = $props();
  const isPriority = $derived(index < PRIORITY_TODOS);
</script>

<li class={['task', { 'is-priority': isPriority, 'is-done': todo.done }]}>
  {#if isPriority}
    <span class="task-number hand-task">{index + 1}</span>
  {/if}
  <label class="check">
    <input
      type="checkbox"
      class="check-input"
      aria-label="Done"
      checked={todo.done}
      onchange={(e) => setTodoDone(todo, e.currentTarget.checked)}
    >
    <svg class="check-box" viewBox="0 0 20 20" width="22" height="22" aria-hidden="true">
      <path class="check-frame" d={CHECK_BOX} />
      <path class="check-tick" d={CHECK_TICK} pathLength="1" />
    </svg>
  </label>
  <input
    type="text"
    class="task-text"
    value={todo.text}
    oninput={(e) => setTodoText(todo, e.currentTarget.value)}
    onkeydown={(e) => onTodoKey(e, todo, index)}
  >
</li>

<style>
  /* Every row is one ruled line of the sheet */
  .task {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: var(--rule-pitch);
    padding: 0 var(--space-1);
  }
  .task:focus-within { box-shadow: inset 0 -1.5px 0 var(--focus); }

  /* Top priorities: a stroke of yellow highlighter across the line, slightly uneven like a real marker */
  .is-priority::before {
    content: "";
    position: absolute;
    left: calc(22px + var(--space-3));      /* starts at the text, after the checkbox */
    right: calc(-1 * var(--space-2));
    top: 50%;
    height: 28px;
    transform: translateY(-50%) rotate(-0.4deg);
    clip-path: polygon(0.8% 16%, 99.2% 2%, 100% 86%, 0% 100%);   /* chisel-tip ends */
    background: var(--note-yellow);
    pointer-events: none;
  }
  .is-priority .task-text { position: relative; }   /* text above the highlight */

  /* Priority number, written in the margin */
  .task-number {
    position: absolute;
    right: calc(100% + var(--space-6));
    color: var(--ink-muted);
  }

  .task-text {
    flex: 1;
    min-width: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--ink);
    font: 400 20px/28px var(--font-hand);
    outline: none;
    text-decoration-thickness: 1.5px;
    text-decoration-color: var(--ink-faint);
    transition: color .15s;
  }
  .is-done .task-text {
    color: var(--ink-faint);
    text-decoration-line: line-through;
  }

  /* Hand-drawn checkbox: the real one is invisible on top of the drawing */
  .check { position: relative; display: inline-flex; flex: none; cursor: pointer; }
  .check-input {
    position: absolute;
    inset: 0;
    width: 22px;
    height: 22px;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  .check-box { display: block; overflow: visible; }
  .check-frame {
    fill: none;
    stroke: var(--line);
    stroke-width: 1.5;
    stroke-linejoin: round;
    transition: stroke .12s;
  }
  .check:hover .check-frame { stroke: var(--ink-muted); }
  .check-tick {
    fill: none;
    stroke: var(--ink);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    transition: stroke-dashoffset .22s ease-out;
  }
  .is-done .check-tick { stroke-dashoffset: 0; }
  .check-input:focus-visible + .check-box {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
    border-radius: var(--radius-1);
  }
  @media (prefers-reduced-motion: reduce) { .check-tick { transition: none; } }

  @media (max-width: 720px) { .task-number { display: none; } }
</style>
