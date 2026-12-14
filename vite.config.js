import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { attachMatches } from './matchServer.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    { name: 'typebattle-matches', configureServer: attachMatches, configurePreviewServer: attachMatches },
    react(),
    tailwindcss(),
  ],
})
