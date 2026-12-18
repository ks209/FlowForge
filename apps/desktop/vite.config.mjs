import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: path('./renderer'),
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path('./renderer/src') } },
  build: {
    outDir: path('./dist'),
    emptyOutDir: true,
    // preview.html is the playground's sandboxed preview, served with a policy of its own.
    rollupOptions: { input: { main: path('./renderer/index.html'), preview: path('./renderer/preview.html') } },
  },
  server: { host: '127.0.0.1', port: 5173 },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'renderer',
          environment: 'jsdom',
          include: ['src/**/*.test.jsx'],
          setupFiles: ['./src/test/setup.jsx'],
        },
      },
      {
        test: {
          name: 'electron',
          root: path('./electron'),
          environment: 'node',
          include: ['**/*.test.js'],
        },
      },
    ],
  },
});
