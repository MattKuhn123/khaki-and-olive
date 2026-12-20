import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the intel lab into one self-contained ../intel/index.html, served at /intel/ next to /play/.

const pack = packed()

export default defineConfig({
  root: 'intel',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../intel'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
