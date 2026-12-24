import { defineConfig } from 'vite';
import { copyFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
/* Laxen för sig, utan karta och bok: npx vite build -c vite.lax.config.ts --outDir <mapp> */
let ut = 'dist-lax';
export default defineConfig({ base: './', publicDir: false, define: { __KARTA__: 'false', __BYTE__: statSync('public/data/brus.webp').size }, build: { target: 'es2022', outDir: ut, emptyOutDir: true, chunkSizeWarningLimit: 900, rollupOptions: { input: 'lax.html' } },
  plugins: [{ name: 'lax', configResolved(c) { ut = resolve(c.root, c.build.outDir); }, closeBundle() { mkdirSync(ut + '/data', { recursive: true }); mkdirSync(ut + '/lax-data', { recursive: true }); copyFileSync('lax-data/KALLOR.txt', ut + '/lax-data/KALLOR.txt'); copyFileSync('public/data/brus.webp', ut + '/data/brus.webp'); renameSync(ut + '/lax.html', ut + '/index.html'); } }] });
