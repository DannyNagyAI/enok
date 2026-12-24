import { defineConfig } from 'vite';
import { copyFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
/* Provbiten med uttern byggs för sig, så att resten av spelet inte påverkas: npx vite build -c vite.utter.config.ts --outDir <mapp> */
let ut = 'dist-utter';
export default defineConfig({ base: './', publicDir: false, define: { __KARTA__: 'false', __BYTE__: statSync('public/data/brus.webp').size }, build: { target: 'es2022', outDir: ut, emptyOutDir: true, chunkSizeWarningLimit: 900, rollupOptions: { input: 'utter.html' } },
  plugins: [{ name: 'utter', configResolved(c) { ut = resolve(c.root, c.build.outDir); }, closeBundle() { mkdirSync(ut + '/data', { recursive: true }); copyFileSync('public/data/brus.webp', ut + '/data/brus.webp'); renameSync(ut + '/utter.html', ut + '/index.html'); } }] });
