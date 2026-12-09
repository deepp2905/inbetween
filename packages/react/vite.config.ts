import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: {
    lib: { entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)), formats: ['es'], fileName: 'index', cssFileName: 'style' },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'framer-motion'],
      // Every export uses hooks or the DOM, so the whole bundle is a client module (Next.js App Router, RSC).
      output: { banner: '"use client";' },
    },
  },
});
