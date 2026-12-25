<script>
  import Dialog from './Dialog.svelte';
  import { calendar } from '../../lib/account.svelte.js';
</script>

<Dialog id="delete-dialog" title="Delete your account?">
  <p class="sans-body">This permanently deletes your QPlan account and every day synced to it. It can't be undone.</p>
  <p class="sans-body">The days saved on this device stay here. Google will ask you to confirm it's you.</p>
  {#if calendar.status === 'connected' || calendar.status === 'reconnect'}
    <label class="check-row sans-body">
      <input type="checkbox" bind:checked={calendar.deleteWithAccount}> Also delete the QPlan calendar from Google Calendar
    </label>
  {/if}
  {#snippet actions()}
    <button class="btn btn--quiet" value="cancel" data-autofocus>Cancel</button>
    <button class="btn btn--danger" value="delete">Delete account</button>
  {/snippet}
</Dialog>

<style>
  .check-row { display: flex; align-items: center; gap: var(--space-2); margin: var(--space-4) 0 0; cursor: pointer; }
  .check-row input { width: 18px; height: 18px; margin: 0; accent-color: var(--ink); }
</style>
