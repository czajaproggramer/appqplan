import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  // 127.0.0.1 answers to localhost too: two origins, so two "devices" when testing sync.
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
});
