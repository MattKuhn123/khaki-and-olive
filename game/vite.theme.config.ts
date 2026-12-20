import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the theme lab into one self-contained ../theme/index.html, served at /theme/ next to /play/.
// The lab shows the real game (../play/) in phone and laptop frames, so build /play/ too.
export default defineConfig({
  root: 'theme',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../theme', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
