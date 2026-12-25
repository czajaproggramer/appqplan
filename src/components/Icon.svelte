<script>
  import { ICONS } from '../lib/icons.js';

  let { name, size = 20 } = $props();
</script>

<svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true">
  <path d={ICONS[name]} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
</svg>
