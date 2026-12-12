import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root,
  appType: 'mpa',
  publicDir: false,
  cacheDir: '../../node_modules/.vite-our-story',
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('../..', import.meta.url)) } },
  server: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    cors: false,
    fs: {
      allow: [
        root,
        fileURLToPath(new URL('../../app/globals.css', import.meta.url)),
        fileURLToPath(new URL('../../components/our-story', import.meta.url)),
        fileURLToPath(new URL('../../node_modules', import.meta.url)),
      ],
    },
  },
});
