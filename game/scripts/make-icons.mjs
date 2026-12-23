// Renders the app icon PNGs into public/ (copied to /play/ by the build).
// Usage: node scripts/make-icons.mjs   (then bump CACHE in public/sw.js, so phones drop the old icon)
// A pack's own icon: PACK=<name> node scripts/make-icons.mjs draws scripts/icon/<name>.ts into src/packs/<name>/icons/,
// which that pack's build puts in place of these (packs.ts).
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
// playwright isn't a project dependency: use the machine's global install
const require = createRequire(import.meta.url)
let chromium
try { ({ chromium } = require('playwright')) } catch { ({ chromium } = require(execSync('npm root -g').toString().trim() + '/playwright')) }
import { writeFileSync, mkdirSync } from 'node:fs'
const pack = (process.env.PACK ?? '').trim(), dir = pack ? `src/packs/${pack}/icons` : 'public'
const server = await createServer({ root: process.cwd(), server: { port: 5199 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch()
const page = await browser.newPage()
await page.goto('http://localhost:5199/scripts/icon/index.html' + (pack ? '?pack=' + pack : ''))
await page.waitForFunction(() => window.ICONS)
const icons = await page.evaluate(() => window.ICONS)
mkdirSync(dir, { recursive: true })
for (const size of [512, 192, 180]) {
  const name = size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`
  writeFileSync(`${dir}/${name}`, Buffer.from(icons[size].split(',')[1], 'base64'))
}
await page.screenshot({ path: process.env.SHOT ?? '/tmp/icons-sheet.png', fullPage: true })
await browser.close(); await server.close()
console.log('wrote to ' + dir + ': icon-512.png, icon-192.png, apple-touch-icon.png')
