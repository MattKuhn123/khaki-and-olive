import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds the battle lab into one self-contained ../battle/index.html, served at /battle/ next to /play/.
export default defineConfig({
  root: 'battle',
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../../battle', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
