import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the radio lab into one self-contained ../radio/index.html, served at /radio/ next to /play/.

export default defineConfig({
  root: 'radio',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../radio', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
