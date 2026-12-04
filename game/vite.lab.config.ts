import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the figure lab into one self-contained ../lab/index.html, served at /lab/ next to /play/.
export default defineConfig({
  root: 'lab',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../lab', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
