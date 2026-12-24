import { defineConfig } from 'vite';
import { copyFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
/* Uttern för sig, utan karta och bok: npx vite build -c vite.utter.config.ts --outDir <mapp> */
let ut = 'dist-utter';
export default defineConfig({ base: './', publicDir: false, define: { __KARTA__: 'false', __BYTE__: statSync('public/data/brus.webp').size }, build: { target: 'es2022', outDir: ut, emptyOutDir: true, chunkSizeWarningLimit: 900, rollupOptions: { input: 'utter.html' } },
  plugins: [{ name: 'utter', configResolved(c) { ut = resolve(c.root, c.build.outDir); }, closeBundle() { mkdirSync(ut + '/data', { recursive: true }); mkdirSync(ut + '/utter-data', { recursive: true }); copyFileSync('utter-data/KALLOR.txt', ut + '/utter-data/KALLOR.txt'); copyFileSync('public/data/brus.webp', ut + '/data/brus.webp'); renameSync(ut + '/utter.html', ut + '/index.html'); } }] });
