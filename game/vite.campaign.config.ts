import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the campaign lab into one self-contained ../campaign/index.html, served at /campaign/ next to /play/.
// Its phone frame shows the real game (../play/), so build /play/ too.
export default defineConfig({
  root: 'campaign',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../campaign', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
