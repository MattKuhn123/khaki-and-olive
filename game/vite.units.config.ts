import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the unit lab into one self-contained ../units/index.html, served at /units/ next to /play/.
const pack = packed()

export default defineConfig({
  root: 'units',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../units'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
