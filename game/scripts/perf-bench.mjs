// Heavy-battle benchmark: a big firefight on a phone-sized screen with chained explosions
// (artillery, napalm, airstrikes, gunships), on a slowed-down CPU, to stand in for a low-end phone.
//
//   npx vite build && node scripts/perf-bench.mjs [--throttle 6] [--secs 25] [--level 1] [--gpu] [--shot out.png]
//
// Serves the repo root (the built /play/ page), starts Sandbox, drops ~70 men and 6 tanks into the
// middle of the screen, then calls a power every 2.5 s at the fight. Prints how long each part of a
// frame takes (sim, effects, drawing, sound) and the frame rate the page reached.
// No GPU by default (--disable-gpu): canvas drawing then runs on the CPU, the worst case, and 'draw' includes
// the pixel work (the canvas is read back after each frame). With --gpu, drawing goes to the GPU process
// (software GL here) and 'draw' is only the page's own work issuing it.
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
// Playwright isn't a dependency of the game: use whichever copy this machine has (require() also looks in NODE_PATH)
const { chromium } = createRequire(import.meta.url)('playwright')

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? true }
const THROTTLE = +arg('throttle', 6), SECS = +arg('secs', 25), LEVEL = +arg('level', 1), GPU = process.argv.includes('--gpu'), SHOT = arg('shot', null)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.webmanifest': 'application/manifest+json' }
const server = http.createServer((q, r) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'
  if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r)
}).listen(0)
const port = server.address().port

const browser = await chromium.launch({ args: [...(GPU ? [] : ['--disable-gpu']), '--autoplay-policy=no-user-gesture-required'] })
// Galaxy A16: 1080 x 2340 screen, about 412 x 915 CSS px (the game caps the canvas at 2x)
const page = await browser.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true })
// the effects use Math.random: seed it so every run draws the same battle
await page.addInitScript(() => { let a = 12345; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })
page.on('pageerror', e => console.error('page error:', e.message))
await page.goto(`http://localhost:${port}/play/`)
await page.waitForFunction(() => window.__kao?.rend)
await page.evaluate(([level, probe, flush]) => {
  const K = window.__kao
  document.getElementById('title').hidden = true
  K.startGame(['arty', 'napalm', 'air', 'heli', 'smoke', 'uav'])
  const sim = K.sim, rend = K.rend
  rend.goLevel(level, { x: 750, y: 520 }); rend.glide = null; rend.view.zoom = rend.levelZooms[level]; rend.centerOn(750, 520)
  // the fight: khaki in the south of the screen, olive in the north, both pushing at each other
  const block = (n, x, y, gap) => Array.from({ length: n }, (_, i) => ({ x: x + (i % 4) * gap, y: y + Math.floor(i / 4) * gap }))
  const mix = ['rifle', 'rifle', 'mg', 'bazooka', 'rifle', 'flame']
  for (let i = 0; i < 6; i++) { const q = sim.makeSquad('khaki', 'rifle', 'Bench K' + i, 'K' + i, block(5, 610 + (i % 3) * 90, 600 + Math.floor(i / 3) * 50, 14), mix.slice(0, 5).map((k, j) => mix[(i + j) % 6])); sim.issue(q, 'attack', 750, 430, true) }
  for (let i = 0; i < 7; i++) { const q = sim.makeSquad('olive', 'olive', 'Bench O' + i, 'O' + i, block(6, 600 + (i % 4) * 80, 380 + Math.floor(i / 4) * 50, 14), mix.map((k, j) => mix[(i + j) % 6]), { ai: 'assault' }); sim.issue(q, 'attack', 750, 640, true) }
  for (const [side, y] of [['khaki', 700], ['olive', 340]]) { const q = sim.makeSquad(side, side === 'khaki' ? 'special' : 'olive', 'Bench T ' + side, 'T' + side, [{ x: 650, y }, { x: 750, y }, { x: 850, y }], ['tank', 'tank', 'tank'], side === 'olive' ? { ai: 'assault' } : { special: 'tank' }); sim.issue(q, 'attack', 750, 520, true) }
  // time the parts of each frame
  const T = (window.__bench = { sim: [], render: [], step: [], apply: [], frames: [], sfx: 0, peak: { parts: 0, units: 0 } })
  const wrap = (o, k, list) => { const f = o[k].bind(o); o[k] = (...a) => { const t = performance.now(); const r = f(...a); list.push(performance.now() - t); return r } }
  wrap(sim, 'tick', T.sim); wrap(rend, 'step', T.step)
  const rf = rend.render.bind(rend); rend.render = (...a) => { const t = performance.now(); T.pt = t; rf(...a); if (flush) rend.ctx.getImageData(0, 0, 1, 1); T.render.push(performance.now() - t); T.peak.parts = Math.max(T.peak.parts, rend.parts.length); T.peak.units = Math.max(T.peak.units, sim.units.filter(u => u.alive).length) }
  // --probe: a build with __P('section') marks in Renderer.render gets each section timed (flushing the canvas at each mark)
  T.sec = {}; globalThis.__P = probe ? name => { rend.ctx.getImageData(0, 0, 1, 1); const n = performance.now(); T.sec[name] = (T.sec[name] ?? 0) + n - T.pt; T.pt = n } : undefined
  let applyT = 0; const af = rend.apply.bind(rend); rend.apply = (ev, play) => { const t = performance.now(); af(ev, (...p) => { T.sfx++; play(...p) }); applyT += performance.now() - t }
  let last = 0; const fr = now => { if (last) { T.frames.push(now - last); T.apply.push(applyT); applyT = 0 } last = now; requestAnimationFrame(fr) }; requestAnimationFrame(fr)
  // a power every 2.5 s, round and round, always ready
  const seq = [['arty', 750, 420], ['napalm', 640, 400, 880, 400], ['air', 750, 600, 750, 300], ['heli', 760, 430], ['arty', 700, 560], ['air', 600, 450, 900, 450]]
  let n = 0; window.__benchTimer = setInterval(() => { const s = seq[n++ % seq.length]; for (const k in sim.powerReadyAt) sim.powerReadyAt[k] = 0; sim.cp = 99; sim.callPower(s[0], { x: s[1], y: s[2] }, s[3] ? { x: s[3], y: s[4] } : undefined) }, 2500)
}, [LEVEL, process.argv.includes('--probe'), !GPU])
if (arg('eval', null)) console.log('eval:', await page.evaluate(arg('eval'))) // try a setting, e.g. --eval "__kao.rend.constructor.FOG_EVERY = 1"
const cdp = await page.context().newCDPSession(page)
await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE })
const PROFILE = process.argv.includes('--profile')
if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start') }
await page.waitForTimeout(SECS * 1000)
if (PROFILE) {
  // self time per function (build with --minify false to get names), top 25
  const { profile } = await cdp.send('Profiler.stop'), self = new Map(), dt = new Map()
  profile.samples.forEach((id, i) => dt.set(id, (dt.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)))
  let total = 0
  for (const n of profile.nodes) { const t = (dt.get(n.id) ?? 0) / 1000; total += t; const c = n.callFrame, k = `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + t) }
  console.log('self time, top functions (ms over the run; total ' + total.toFixed(0) + ')')
  for (const [k, t] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(t.toFixed(0).padStart(7), (100 * t / total).toFixed(1).padStart(5) + '%', k)
}
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
if (SHOT) await page.screenshot({ path: SHOT })
const r = await page.evaluate(() => { clearInterval(window.__benchTimer); return window.__bench })
if (arg('dump', null)) console.log('dump:', await page.evaluate(arg('dump'))) // read something back at the end
await browser.close(); server.close()

const stats = a => { const s = [...a].sort((x, y) => x - y), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; return { mean: s.reduce((x, y) => x + y, 0) / (s.length || 1), p50: q(0.5), p95: q(0.95), max: s[s.length - 1] ?? 0, n: s.length } }
const f = x => x.toFixed(1).padStart(6)
console.log(`throttle ${THROTTLE}x, ${GPU ? 'GPU' : 'no GPU'}, zoom level ${LEVEL}, ${SECS}s; peak ${r.peak.units} men alive, ${r.peak.parts} particles, ${r.sfx} sounds asked`)
console.log('part            mean    p50    p95    max  (ms, CPU-throttled)')
// sim ticks: summed per frame isn't recorded, so show per tick
for (const [k, a] of [['sim tick', r.sim], ['effects step', r.step], ['events+sound', r.apply], ['draw (render)', r.render], ['frame gap', r.frames]]) { const s = stats(a); console.log(`${k.padEnd(14)} ${f(s.mean)} ${f(s.p50)} ${f(s.p95)} ${f(s.max)}`) }
if (Object.keys(r.sec).length) { const tot = Object.values(r.sec).reduce((a, b) => a + b, 0); console.log('draw sections (ms per frame; time up to each mark):'); for (const [k, v] of Object.entries(r.sec)) console.log(`  ${k.padEnd(26)} ${f(v / r.render.length)} ${(100 * v / tot).toFixed(0).padStart(4)}%`) }
const fs_ = stats(r.frames); console.log(`fps ${(1000 / fs_.mean).toFixed(1)}  (frames over 50 ms: ${r.frames.filter(x => x > 50).length} of ${r.frames.length})`)
