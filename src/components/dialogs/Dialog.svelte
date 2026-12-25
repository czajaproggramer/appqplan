<!-- A sheet of paper over a dimmed page. Opened with askDialog(id), which resolves to the
     value of the button that closed it. data-autofocus marks the button to focus. -->
<script>
  let { id, title, children, choices, actions } = $props();
</script>

<dialog {id} aria-labelledby="{id}-title">
  <form method="dialog">
    <h2 id="{id}-title" class="hand-title">{title}</h2>
    {@render children()}
    {#if choices}
      <div class="choices">{@render choices()}</div>
    {/if}
    <div class="actions">{@render actions()}</div>
  </form>
</dialog>

<style>
  dialog {
    width: min(460px, calc(100vw - 2 * var(--space-4)));
    padding: var(--space-6);
    border: 0;
    border-radius: var(--radius-0);
    background: var(--paper-sheet);
    color: var(--ink);
    box-shadow: var(--shadow-sheet);
  }
  dialog::backdrop { background: rgba(47, 43, 38, 0.3); }
  h2 { margin: 0 0 var(--space-3); }
  dialog :global(p) { margin: 0 0 var(--space-3); }
  .choices { display: grid; gap: var(--space-2); margin: var(--space-4) 0; }
  .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--space-3); margin-top: var(--space-4); }
</style>
