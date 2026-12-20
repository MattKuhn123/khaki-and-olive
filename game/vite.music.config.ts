import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the music lab into one self-contained ../music/index.html, served at /music/ next to /play/.
const pack = packed()

export default defineConfig({
  root: 'music',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../music'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
