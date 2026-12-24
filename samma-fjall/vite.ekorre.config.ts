import { defineConfig } from 'vite';
import { copyFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
/* Provbiten med ekorren byggs för sig, så att fjället inte påverkas: npx vite build -c vite.ekorre.config.ts --outDir <mapp> */
let ut = 'dist-ekorre';
export default defineConfig({ base: './', publicDir: false, define: { __KARTA__: 'false', __BYTE__: statSync('public/data/brus.webp').size }, build: { target: 'es2022', outDir: ut, emptyOutDir: true, chunkSizeWarningLimit: 900, rollupOptions: { input: 'ekorre.html' } },
  plugins: [{ name: 'ekorre', configResolved(c) { ut = resolve(c.root, c.build.outDir); }, closeBundle() { mkdirSync(ut + '/data', { recursive: true }); copyFileSync('public/data/brus.webp', ut + '/data/brus.webp'); renameSync(ut + '/ekorre.html', ut + '/index.html'); } }] });
