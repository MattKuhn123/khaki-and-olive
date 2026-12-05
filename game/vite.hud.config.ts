import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the HUD lab into one self-contained ../hud/index.html, served at /hud/ next to /play/.
// The lab shows the real game (../play/) in phone and laptop frames, so build /play/ too.
export default defineConfig({
  root: 'hud',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../hud', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
