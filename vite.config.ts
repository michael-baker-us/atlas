import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/atlas/',
  plugins: [react()],
  // The lazy map entry includes MapLibre's renderer and worker.
  build: { chunkSizeWarningLimit: 1200 },
});
