import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'

// Builds the campaign lab into one self-contained ../campaign/index.html, served at /campaign/ next to /play/.
// Its phone frame shows the real game (../play/), so build /play/ too.
const pack = packed()

export default defineConfig({
  root: 'campaign',
  base: './',
  define: pack.define,
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../campaign'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
