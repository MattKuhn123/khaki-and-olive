import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the powers lab into one self-contained ../powers/index.html, served at /powers/ next to /play/.
export default defineConfig({
  root: 'powers',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../powers', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
