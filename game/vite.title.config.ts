import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the title lab into one self-contained ../title/index.html, served at /title/ next to /play/.
// The lab shows the real game (../play/) in phone and laptop frames, so build /play/ too.
const pack = packed()

export default defineConfig({
  root: 'title',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../title'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
