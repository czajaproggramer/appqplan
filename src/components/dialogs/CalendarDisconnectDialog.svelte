<script>
  import Choice from './Choice.svelte';
  import Dialog from './Dialog.svelte';
</script>

<Dialog id="calendar-dialog" title="Disconnect Google Calendar?">
  <p class="sans-body">QPlan stops sending your blocks to Google. What should happen to the QPlan calendar there?</p>
  {#snippet choices()}
    <Choice value="delete" title="Delete it from Google" text="The QPlan calendar and all its blocks disappear from Google Calendar." />
    <Choice value="keep" title="Keep it in Google" text="The blocks stay but stop updating. You can delete the calendar in Google later." />
  {/snippet}
  {#snippet actions()}
    <button class="btn btn--ghost" value="cancel">Cancel</button>
  {/snippet}
</Dialog>
