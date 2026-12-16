import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the intel lab into one self-contained ../intel/index.html, served at /intel/ next to /play/.

export default defineConfig({
  root: 'intel',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../intel', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
