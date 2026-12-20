import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the HUD lab into one self-contained ../hud/index.html, served at /hud/ next to /play/.
// The lab shows the real game (../play/) in phone and laptop frames, so build /play/ too.
const pack = packed()

export default defineConfig({
  root: 'hud',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../hud'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
