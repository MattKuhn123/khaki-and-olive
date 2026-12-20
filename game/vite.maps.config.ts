import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { packed, packOut } from './packs'
import { simPrint } from './sim-print'

// Builds the map and mission lab into one self-contained ../maps/index.html, served at /maps/ next to /play/.
const pack = packed()

export default defineConfig({
  root: 'maps',
  base: './',
  // the battle code's fingerprint, for saved replays (sim-print.ts)
  define: { __SIM_PRINT__: JSON.stringify(simPrint()), ...pack.define },
  plugins: [...pack.plugins, viteSingleFile()],
  build: { outDir: packOut('../../maps'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  worker: { format: 'es', plugins: () => packed().plugins },
})
