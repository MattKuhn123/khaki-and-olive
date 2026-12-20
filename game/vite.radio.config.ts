import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the radio lab into one self-contained ../radio/index.html, served at /radio/ next to /play/.

const pack = packed()

export default defineConfig({
  root: 'radio',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../radio'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
