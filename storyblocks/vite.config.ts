import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    // In development the API runs separately (npm run dev:all starts both).
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
})
