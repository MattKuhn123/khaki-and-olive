import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the map and mission lab into one self-contained ../maps/index.html, served at /maps/ next to /play/.
export default defineConfig({
  root: 'maps',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../maps', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  worker: { format: 'es' },
})
