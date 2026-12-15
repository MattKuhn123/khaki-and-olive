import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the music lab into one self-contained ../music/index.html, served at /music/ next to /play/.
export default defineConfig({
  root: 'music',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../music', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
