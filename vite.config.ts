import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5220,
    host: true,
    strictPort: false,
  },
  preview: {
    port: 5220,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
