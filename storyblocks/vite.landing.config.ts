import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The landing page as one self-contained HTML file (for hosted previews).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { outDir: 'dist-landing', assetsInlineLimit: 100_000_000, rollupOptions: { input: 'landing.html' } },
  define: {
    'import.meta.env.VITE_APP_URL': JSON.stringify(process.env.VITE_APP_URL ?? './index.html'),
  },
})
