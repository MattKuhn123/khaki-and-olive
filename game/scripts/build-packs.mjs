// Builds every page for the army men game, then again for each pack in src/packs (packs.ts):
// /play/, /maps/ ... and /<pack>/play/, /<pack>/maps/ ... `npm run build` runs this.
import { execSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'

const dir = new URL('../src/packs/', import.meta.url)
const packs = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() && /^[a-z][a-z0-9]{1,19}$/.test(d.name)).map(d => d.name).sort() : []
for (const pack of ['', ...packs]) {
  console.log(`\n=== building ${pack ? `the ${pack} pack` : 'the army men game'} ===`)
  execSync('npm run build:pages', { stdio: 'inherit', env: { ...process.env, PACK: pack } })
}
