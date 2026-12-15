import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('../shared/src/index.js', import.meta.url)),
      // Bundled seed brand list (offline autocomplete fallback).
      '@data': fileURLToPath(new URL('../server/data', import.meta.url)),
    },
  },
  server: { port: 5173 },
});
