<!-- A large button in a dialog: what it does, and what that means -->
<script>
  let { value, title, text } = $props();
</script>

<button class="choice" {value}>
  <span class="hand-task">{title}</span>
  <span class="choice-text sans-body">{text}</span>
</button>

<style>
  .choice {
    display: grid;
    gap: 2px;
    padding: var(--space-3) var(--space-4);
    border: 1.5px solid var(--line);
    border-radius: var(--radius-1);
    background: none;
    color: var(--ink);
    text-align: left;
    cursor: pointer;
    transition: background-color .12s;
  }
  .choice:hover { background: var(--paper-sunk); }
  .choice:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .choice-text { color: var(--ink-muted); }
</style>
