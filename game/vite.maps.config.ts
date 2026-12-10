import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { simPrint } from './sim-print'

// Builds the map and mission lab into one self-contained ../maps/index.html, served at /maps/ next to /play/.
export default defineConfig({
  root: 'maps',
  base: './',
  // the battle code's fingerprint, for saved replays (sim-print.ts)
  define: { __SIM_PRINT__: JSON.stringify(simPrint()) },
  plugins: [viteSingleFile()],
  build: { outDir: '../../maps', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  worker: { format: 'es' },
})
