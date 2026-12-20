import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  // Relative base so the build works both at a domain root and under /epoch/ on GitHub Pages.
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    // three.js is most of the bundle and is needed up front; one chunk is fine for now.
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      input: {
        main: at('./index.html'),
        lookdev: at('./lookdev.html'),
        gallery: at('./gallery.html'),
      },
    },
  },
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
