import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { simPrint } from './sim-print'
import { packData, packName, packTheme } from './packs'

// Builds one self-contained index.html into ../play/, so GitHub Pages can serve
// the rebuild at /play/ next to the prototype without touching it.
// PACK=<name> builds another version of the game from src/packs/<name>/ into ../<name>/play/ (packs.ts).
export default defineConfig({
  base: './',
  // the battle code's fingerprint, for saved replays (sim-print.ts)
  define: { __SIM_PRINT__: JSON.stringify(simPrint()) },
  plugins: [packData(), packTheme(), viteSingleFile()],
  build: { outDir: packName() ? `../${packName()}/play` : '../play', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  test: { include: ['test/**/*.test.ts'], testTimeout: 60000 },
} as any)
