import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the unit lab into one self-contained ../units/index.html, served at /units/ next to /play/.
export default defineConfig({
  root: 'units',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../units', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
