import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the terrain lab into one self-contained ../terrain/index.html, served at /terrain/ next to /play/.
// The lab draws maps with the game's own renderer, bundled in.
const pack = packed()

export default defineConfig({
  root: 'terrain',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../terrain'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
