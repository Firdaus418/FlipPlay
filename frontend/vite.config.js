import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        vibeGrid: resolve(__dirname, 'vibe-grid.html'),
        login: resolve(__dirname, 'login.html'),
        register: resolve(__dirname, 'register.html'),
        creatorStudio: resolve(__dirname, 'creator-studio.html'),
        collection: resolve(__dirname, 'collection.html'),
        quiz: resolve(__dirname, 'quiz.html'),
      },
    },
  },
});
