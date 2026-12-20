import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the powers lab into one self-contained ../powers/index.html, served at /powers/ next to /play/.
const pack = packed()

export default defineConfig({
  root: 'powers',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../powers'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
