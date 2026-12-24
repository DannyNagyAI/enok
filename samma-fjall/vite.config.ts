import { defineConfig } from 'vite';
import { cpSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
// hur mycket fjällets data väger, så att laddningsbilden kan visa sann framdrift
const dir = new URL('./public/data/', import.meta.url), byte = readdirSync(dir).reduce((s, f) => s + statSync(new URL(f, dir)).size, 0);
let ut = 'dist';
/* Fem sidor: kartan och fjället, ekorrens skog, björnens berg, utterns kust och laxens älv. Var och en hämtar bara sitt eget */
export default defineConfig({ define: { __BYTE__: byte, __KARTA__: 'true' }, build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: ['index.html', 'ekorre.html', 'bjorn.html', 'utter.html', 'lax.html'] } },
  plugins: [{ name: 'wilda', /* loggan ligger direkt i sidan, så att den syns i första bilden */ transformIndexHtml: h => h.replaceAll('<!--logga-->', readFileSync('src/logga.svg', 'utf8')), configResolved(c) { ut = resolve(c.root, c.build.outDir); }, closeBundle() { cpSync('bjorn-data', ut + '/bjorn-data', { recursive: true }); cpSync('utter-data/KALLOR.txt', ut + '/utter-data/KALLOR.txt'); cpSync('lax-data/KALLOR.txt', ut + '/lax-data/KALLOR.txt'); } },
    { name: 'vy', /* kartans foto av platsen ligger bakom titeln medan spelet hämtas, och tonar sedan över i den levande bilden */ transformIndexHtml: { order: 'post', handler: (h, c) => { const p = /(ekorre|bjorn|utter|lax)\.html$/.exec(c.path)?.[1]; return p ? h.replace('</title>', `</title>\n<style>body{background-image:url(./plats-${p}.webp)}</style>`) : h; } } }] });
