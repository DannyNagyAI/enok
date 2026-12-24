import { defineConfig } from 'vite';
import { copyFileSync, cpSync, mkdirSync, readdirSync, renameSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
/* Provbiten med björnen byggs för sig, som ekorren: npx vite build -c vite.bjorn.config.ts --outDir <mapp> */
let ut = 'dist-bjorn';
export default defineConfig({ base: './', publicDir: false, define: { __KARTA__: 'false', __BYTE__: readdirSync('bjorn-data').reduce((s, f) => s + statSync('bjorn-data/' + f).size, statSync('public/data/brus.webp').size) }, build: { target: 'es2022', outDir: ut, emptyOutDir: true, chunkSizeWarningLimit: 900, rollupOptions: { input: 'bjorn.html' } },
  plugins: [{ name: 'bjorn', configResolved(c) { ut = resolve(c.root, c.build.outDir); }, closeBundle() { mkdirSync(ut + '/data', { recursive: true }); copyFileSync('public/data/brus.webp', ut + '/data/brus.webp'); cpSync('bjorn-data', ut + '/bjorn-data', { recursive: true }); renameSync(ut + '/bjorn.html', ut + '/index.html'); } }] });
