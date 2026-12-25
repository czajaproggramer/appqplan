<!-- A switch between a few options, e.g. am/pm | 24h -->
<script>
  let { label, options, value, onselect } = $props();   // options: { value: text }
</script>

<div class="segmented" role="group" aria-label={label}>
  {#each Object.entries(options) as [option, text] (option)}
    <button type="button" aria-pressed={option === value} onclick={() => onselect(option)}>{text}</button>
  {/each}
</div>

<style>
  .segmented {
    display: inline-flex;
    margin-bottom: var(--space-2);
    border: 1.5px solid var(--line);
    border-radius: var(--radius-1);
  }
  button {
    padding: 2px var(--space-3);
    border: 0;
    background: none;
    color: var(--ink-muted);
    font: 500 13px/18px var(--font-sans);
    letter-spacing: 0.02em;
    cursor: pointer;
    transition: background-color .12s, color .12s;
  }
  button + button { border-left: 1.5px solid var(--line); }
  button:hover { color: var(--ink); }
  button[aria-pressed="true"] { background: var(--paper-sunk); color: var(--ink); }
  button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
</style>
