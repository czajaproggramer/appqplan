<!-- Explains that QPlan wins, before Google's pop-up -->
<script>
  import Dialog from './Dialog.svelte';
</script>

<Dialog id="calendar-connect-dialog" title="Connect Google Calendar?">
  <p class="sans-body">QPlan adds a "QPlan" calendar to your Google Calendar and keeps your blocks there, from today onward.</p>
  <p class="sans-body"><strong>Plan in QPlan.</strong> If you move, change or delete a QPlan block in Google Calendar, QPlan puts it back to match your plan at the next sync.</p>
  {#snippet actions()}
    <button class="btn btn--ghost" value="cancel">Cancel</button>
    <button class="btn btn--quiet" value="connect" data-autofocus>Continue with Google</button>
  {/snippet}
</Dialog>
