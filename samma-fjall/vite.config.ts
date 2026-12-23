import { defineConfig } from 'vite';
import { readdirSync, statSync } from 'node:fs';
// hur mycket fjällets data väger, så att laddningsbilden kan visa sann framdrift
const dir = new URL('./public/data/', import.meta.url), byte = readdirSync(dir).reduce((s, f) => s + statSync(new URL(f, dir)).size, 0);
export default defineConfig({ define: { __BYTE__: byte }, build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
