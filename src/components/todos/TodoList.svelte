<script>
  import TodoItem from './TodoItem.svelte';
  import { IS_MAC, PRIORITY_TODOS } from '../../lib/config.js';
  import { planner } from '../../lib/planner.svelte.js';
</script>

<section class="todo-section" aria-labelledby="todo-title">
  <div class="paper paper--ruled paper--margin paper--stacked">
    <h2 id="todo-title" class="sheet-title hand-title">To do</h2>
    <ul class="task-list">
      {#each planner.todos.slice(0, PRIORITY_TODOS) as todo, i (todo)}
        <TodoItem {todo} index={i} />
      {/each}
    </ul>
    <ul class="task-list">
      {#each planner.todos.slice(PRIORITY_TODOS) as todo, i (todo)}
        <TodoItem {todo} index={PRIORITY_TODOS + i} />
      {/each}
    </ul>
  </div>
  <p class="hint sans-label"><kbd>Enter</kbd> next line · <kbd>Shift</kbd>+<kbd>Enter</kbd> done · <kbd>{IS_MAC ? '⌘' : 'Ctrl'}</kbd>+<kbd>↑</kbd><kbd>↓</kbd> move</p>
</section>

<style>
  .task-list { list-style: none; margin: 0; padding: 0; }

  @media (min-width: 721px) {
    /* A scrolling column keeps room around the sheet so its shadow isn't clipped */
    .todo-section {
      min-height: 0;
      overflow-y: auto;
      margin: 0 calc(-1 * var(--space-4));
      padding: 0 var(--space-4) var(--space-4);
    }
  }
</style>
