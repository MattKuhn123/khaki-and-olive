import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the sound lab into one self-contained ../sfx/index.html, served at /sfx/ next to /play/.
export default defineConfig({
  root: 'sfx',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../sfx', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
