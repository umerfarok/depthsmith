import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// The sample itself is the folder above: its pictures are read from there, and the build is written there.
export default defineConfig(({ isSsrBuild }) => ({ plugins: [react()], base: './', publicDir: '..',
  build: isSsrBuild ? { copyPublicDir: false } : { outDir: '..', emptyOutDir: false, copyPublicDir: false, rollupOptions: { input: ['sample.html', 'app.html'], output: { entryFileNames: 'assets/page.js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' } } } }));
