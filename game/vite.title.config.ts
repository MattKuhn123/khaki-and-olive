import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the title lab into one self-contained ../title/index.html, served at /title/ next to /play/.
// The lab shows the real game (../play/) in phone and laptop frames, so build /play/ too.
export default defineConfig({
  root: 'title',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../title', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
