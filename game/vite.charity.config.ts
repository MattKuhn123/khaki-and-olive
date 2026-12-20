import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the charity lab into one self-contained ../charity/index.html, served at /charity/ next to /play/.

const pack = packed()

export default defineConfig({
  root: 'charity',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../charity'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
