import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the menus lab into one self-contained ../menus/index.html, served at /menus/ next to /play/.

const pack = packed()

export default defineConfig({
  root: 'menus',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../menus'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
