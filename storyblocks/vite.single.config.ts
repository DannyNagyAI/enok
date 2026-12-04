import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const empty = fileURLToPath(new URL('./src/lib/empty-module.ts', import.meta.url))
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds everything (JS, CSS, fonts) into one self-contained HTML file.
export default defineConfig({
  // jsPDF extras we never call (pdf.html, SVG import) – keep them out of the bundle
  resolve: { alias: { html2canvas: empty, dompurify: empty, canvg: empty } },
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { outDir: 'dist-single', assetsInlineLimit: 100_000_000 },
  // The single-file demo never talks to a server.
  define: { 'import.meta.env.VITE_OFFLINE_ONLY': JSON.stringify('true') },
})
