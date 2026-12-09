import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs, so dist/ also works from a subpath.
  base: './',
  // main.js loads its data with top-level await, which needs ES2022
  // (Chrome/Edge 89+, Firefox 89+, Safari 15+).
  build: { target: 'es2022' },
  server: { host: '127.0.0.1', port: 4175, strictPort: true },
  preview: { host: '127.0.0.1', port: 4176, strictPort: true },
});
