import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the sound lab into one self-contained ../sfx/index.html, served at /sfx/ next to /play/.
const pack = packed()

export default defineConfig({
  root: 'sfx',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../sfx'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
