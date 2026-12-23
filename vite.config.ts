import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Rutas relativas: funciona bajo /<repositorio>/ en GitHub Pages.
  base: './',
  plugins: [react()],
})
