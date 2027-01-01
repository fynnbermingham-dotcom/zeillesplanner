import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

// In de single-file build verwijzen we niet naar losse bestanden: iconen worden inline.
function inlineIconen(): Plugin {
  return {
    name: 'inline-iconen',
    transformIndexHtml(html) {
      const svg = readFileSync('public/icon.svg', 'utf8');
      const png = readFileSync('public/apple-touch-icon.png').toString('base64');
      return html
        .replace(/\s*<link rel="manifest"[^>]*>/, '')
        .replace('href="./icon.svg"', `href="data:image/svg+xml,${encodeURIComponent(svg)}"`)
        .replace('href="./apple-touch-icon.png"', `href="data:image/png;base64,${png}"`);
    },
  };
}

// `npm run build`        -> dist/        (PWA met service worker, voor eigen hosting)
// `npm run build:single` -> dist-single/ (alles in één index.html)
export default defineConfig(({ mode }) => ({
  plugins: mode === 'single' ? [react(), inlineIconen(), viteSingleFile()] : [react()],
  base: './',
  define: { __SINGLE__: JSON.stringify(mode === 'single') },
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    copyPublicDir: false,
    emptyOutDir: true,
  },
}));
