<!-- First log-in when this device and the account both have saved days -->
<script>
  import Choice from './Choice.svelte';
  import Dialog from './Dialog.svelte';
  import { account } from '../../lib/account.svelte.js';

  const days = (n) => `${n} saved ${n === 1 ? 'day' : 'days'}`;
</script>

<Dialog id="merge-dialog" title="Combine your plans?">
  <p class="sans-body">This device has <strong>{days(account.merge.local)}</strong>. Your account has <strong>{days(account.merge.cloud)}</strong>.</p>
  {#snippet choices()}
    <Choice value="combine" title="Combine both" text="Keep the days from both. If a date has plans in both, the one edited last wins." />
    <Choice value="device" title="Keep only this device's days" text="Your account's days are replaced with this device's." />
    <Choice value="cloud" title="Keep only your account's days" text="This device's days are replaced with your account's." />
  {/snippet}
  {#snippet actions()}
    <button class="btn btn--ghost" value="cancel">Cancel and log out</button>
  {/snippet}
</Dialog>
