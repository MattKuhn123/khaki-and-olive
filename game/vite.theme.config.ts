import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the theme lab into one self-contained ../theme/index.html, served at /theme/ next to /play/.
// The lab shows the real game (../play/) in phone and laptop frames, so build /play/ too.
const pack = packed()

export default defineConfig({
  root: 'theme',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../theme'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
