import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// base: o GitHub Pages publica este repositório em
// https://clebervieira25.github.io/PertoDaQui-Prototipo/
export default defineConfig({
  plugins: [react()],
  base: '/PertoDaQui-Prototipo/',
})
