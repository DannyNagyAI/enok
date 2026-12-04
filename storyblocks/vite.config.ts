import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const empty = fileURLToPath(new URL('./src/lib/empty-module.ts', import.meta.url))

export default defineConfig({
  // jsPDF extras we never call (pdf.html, SVG import) – keep them out of the bundle
  resolve: { alias: { html2canvas: empty, dompurify: empty, canvg: empty } },
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: { input: { main: 'index.html', landing: 'landing.html' } },
  },
  server: {
    // In development the API runs separately (npm run dev:all starts both).
    // The API checks that Origin matches its own host (CSRF protection). In development the
    // page lives on :5173, so the dev proxy presents itself as the API's own origin.
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true, headers: { origin: 'http://127.0.0.1:8787' } },
    },
  },
})
