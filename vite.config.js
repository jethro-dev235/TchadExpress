import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages : le site est servi sous /TchadExpress/
  base: '/TchadExpress/',
})
