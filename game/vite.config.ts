import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds one self-contained index.html into ../play/, so GitHub Pages can serve
// the rebuild at /play/ next to the prototype without touching it.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: '../play', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  test: { include: ['test/**/*.test.ts'], testTimeout: 60000 },
} as any)
