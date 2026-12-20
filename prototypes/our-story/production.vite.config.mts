import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The runtime contains authored material and is served exclusively by Next's
// authenticated route. It must never be copied into public or .next/static.
export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('../..', import.meta.url)) },
  },
  build: {
    outDir: 'build/our-story-runtime',
    emptyOutDir: true,
    sourcemap: false,
    rolldownOptions: { output: { codeSplitting: false } },
    lib: {
      entry: fileURLToPath(new URL('./production.tsx', import.meta.url)),
      formats: ['es'],
      fileName: () => 'story.js',
      cssFileName: 'story',
    },
  },
});
