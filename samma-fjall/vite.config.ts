import { defineConfig } from 'vite';
import { cpSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
// hur mycket fjällets data väger, så att laddningsbilden kan visa sann framdrift
const dir = new URL('./public/data/', import.meta.url), byte = readdirSync(dir).reduce((s, f) => s + statSync(new URL(f, dir)).size, 0);
let ut = 'dist';
/* Fyra sidor: kartan och fjället, ekorrens skog, björnens berg och utterns kust. Var och en hämtar bara sitt eget */
export default defineConfig({ define: { __BYTE__: byte, __KARTA__: 'true' }, build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: ['index.html', 'ekorre.html', 'bjorn.html', 'utter.html'] } },
  plugins: [{ name: 'wilda', /* loggan ligger direkt i sidan, så att den syns i första bilden */ transformIndexHtml: h => h.replaceAll('<!--logga-->', readFileSync('src/logga.svg', 'utf8')), configResolved(c) { ut = resolve(c.root, c.build.outDir); }, closeBundle() { cpSync('bjorn-data', ut + '/bjorn-data', { recursive: true }); cpSync('utter-data/KALLOR.txt', ut + '/utter-data/KALLOR.txt'); } }] });
