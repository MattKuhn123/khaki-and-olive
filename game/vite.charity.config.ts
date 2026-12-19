import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the charity lab into one self-contained ../charity/index.html, served at /charity/ next to /play/.

export default defineConfig({
  root: 'charity',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../charity', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
