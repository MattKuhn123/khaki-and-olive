import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the terrain lab into one self-contained ../terrain/index.html, served at /terrain/ next to /play/.
// The lab draws maps with the game's own renderer, bundled in.
export default defineConfig({
  root: 'terrain',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../terrain', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
