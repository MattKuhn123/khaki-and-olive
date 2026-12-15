import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the menus lab into one self-contained ../menus/index.html, served at /menus/ next to /play/.

export default defineConfig({
  root: 'menus',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../menus', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
