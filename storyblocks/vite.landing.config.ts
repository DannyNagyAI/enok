import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const empty = fileURLToPath(new URL('./src/lib/empty-module.ts', import.meta.url))
import { viteSingleFile } from 'vite-plugin-singlefile'

// The landing page as one self-contained HTML file (for hosted previews).
export default defineConfig({
  // jsPDF extras we never call (pdf.html, SVG import) – keep them out of the bundle
  resolve: { alias: { html2canvas: empty, dompurify: empty, canvg: empty } },
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { outDir: 'dist-landing', assetsInlineLimit: 100_000_000, rollupOptions: { input: 'landing.html' } },
  define: {
    'import.meta.env.VITE_APP_URL': JSON.stringify(process.env.VITE_APP_URL ?? './index.html'),
  },
})
