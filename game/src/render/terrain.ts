// Paints the ground once per mission: sand, wadi, tracks, tape, obstacles and the scrub layer.
import { THEME } from '../data/theme'
import type { MissionDef } from '../missions/types'
import { clamp, mulberry32, roundOff } from '../sim/geom'
import { STATS } from '../data/stats'
import { CLIFF_DROP } from '../data/maps'
import { hillCuts, cutsNear, hillHeight, type Cut, type World } from '../sim/world'
import { biomeLook, type BiomeLook, type LightLook } from '../data/biomes'
import { drawProp } from './props'
import { inLight, lightOf, litLook, outlines, paintBands, paintShadows, paintSunlight } from './light'

export const TS = 2
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}

/** res: canvas pixels per map pixel. A phone short on canvas memory may refuse the full-size
 *  picture (getContext gives null); then the ground is painted at half the detail instead of not at all. */
/** Canvas pixels a ground picture may have: about what a phone browser allows in one canvas. A map
 *  past the recommended size gets a coarser ground picture instead of none. */
export const CANVAS_PX = 16e6
/** The finest detail a map's ground can be painted at, at most `want` canvas pixels per map pixel. */
export const resFor = (w: number, h: number, want: number) => Math.min(want, Math.sqrt(CANVAS_PX / (w * h)))
/** lit: painted in the light of the mission's time of day; otherwise the plain ground. */
export function paintTerrain(m: MissionDef, world: World, lit = false, res = resFor(m.size.w, m.size.h, TS)): { terrain: HTMLCanvasElement; scrubLayer: HTMLCanvasElement } {
  const W = m.size.w, H = m.size.h
  const terrain = document.createElement('canvas'); terrain.width = Math.round(W * res); terrain.height = Math.round(H * res)
  const scrubLayer = document.createElement('canvas'); scrubLayer.width = Math.round(W * res); scrubLayer.height = Math.round(H * res)
  const g0 = terrain.getContext('2d'), s0 = scrubLayer.getContext('2d')
  if (!g0 || !s0) { terrain.width = terrain.height = scrubLayer.width = scrubLayer.height = 0; if (res > 1) return paintTerrain(m, world, lit, 1); if (res > 0.5) return paintTerrain(m, world, lit, 0.5); throw new Error('no canvas memory for the ground') }
  const g = g0, r = mulberry32(m.terrain.seed); g.setTransform(res, 0, 0, res, 0, 0)
  const sgc = s0; sgc.setTransform(res, 0, 0, res, 0, 0)
  const T = m.terrain, light = lit ? lightOf(T.biome, T.time) : null, L = light ? litLook(T.biome, light) : biomeLook(T.biome)
  const seen = (c: string) => (light ? inLight(c, light.tint) : c)
  paintGround(g, r, W, H, L, T, light)
  if (T.paint) paintMap(g, r, T.paint, L)
  if (light) paintSunlight(g, W, H, light)
  const tp = T.tape
  if (tp.w) {
    g.strokeStyle = L.camp.tape; g.lineWidth = 2; g.setLineDash([10, 6]); g.strokeRect(tp.x, tp.y, tp.w, tp.h); g.setLineDash([])
    g.fillStyle = L.camp.label; g.font = '600 13px "Barlow Condensed", Arial Narrow, sans-serif'; g.fillText(tp.label, tp.x + 10, tp.y + 17)
    // your side's trucks, parked at the command post, in the game's own vehicle paint (theme.ts)
    if (L.camp.trucks) for (const [x, y] of [[tp.x + tp.w / 2 - 40, tp.y + tp.h - 40], [tp.x + tp.w / 2 + 10, tp.y + tp.h - 36]]) {
      g.save(); g.translate(x, y); g.fillStyle = 'rgba(80,60,30,.3)'; g.fillRect(-9, -20, 24, 46); g.fillStyle = seen(THEME.battle.khakiDeep); g.fillRect(-12, -24, 24, 46); g.fillStyle = seen(THEME.battle.khaki); g.fillRect(-10, -22, 20, 26); g.fillStyle = seen(THEME.battle.khakiLight); g.fillRect(-9, 8, 18, 11); g.fillStyle = seen(THEME.battle.glass); g.fillRect(-7, 11, 14, 4); g.restore()
    }
  }
  if (light) paintShadows(g, world, light)
  for (const o of world.ob) {
    if (o.k === 'rock') {
      g.save(); g.translate(o.x, o.y)
      g.fillStyle = 'rgba(80,60,30,.28)'; g.beginPath(); o.poly!.forEach(([x, y], i) => (i ? g.lineTo(x + 4, y + 5) : g.moveTo(x + 4, y + 5))); g.fill()
      g.fillStyle = L.rocks.color; g.beginPath(); o.poly!.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill()
      const gr = g.createLinearGradient(-o.r, -o.r, o.r, o.r); gr.addColorStop(0, 'rgba(255,245,220,.35)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(50,38,20,.35)'); g.fillStyle = gr; g.fill()
      g.strokeStyle = 'rgba(70,55,35,.5)'; g.lineWidth = 1; g.stroke()
      g.strokeStyle = 'rgba(70,55,35,.35)'; g.beginPath(); g.moveTo(-o.r * 0.3, -o.r * 0.1); g.lineTo(o.r * 0.1, o.r * 0.25); g.lineTo(o.r * 0.35, o.r * 0.15); g.stroke()
      if (L.rocks.cap) { g.fillStyle = L.rocks.capColor; g.beginPath(); g.ellipse(-o.r * 0.2, -o.r * 0.35, o.r * 0.55, o.r * 0.3, -0.3, 0, 7); g.fill() }
      g.restore()
    } else if (o.k === 'bld') {
      if (!o.blow && !(o.pill && L.ramparts === 'timber')) drawBuilding(g, o, L) // (a timber tower is drawn live: render/forts.ts)
    } else if (o.k === 'bags' && L.ramparts === 'timber') drawRampart(g, o, seen)
    else if (o.k === 'bags') {
      g.fillStyle = 'rgba(80,60,30,.25)'; g.fillRect(o.x + 3, o.y + 4, o.w, o.h)
      const horiz = o.w >= o.h, len = horiz ? o.w : o.h, n = Math.max(1, Math.round(len / 13))
      for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
        const sl = len / n, off = row ? sl / 2 : 0; if (row && i === n - 1) continue
        const bx = horiz ? o.x + i * sl + off : o.x + (row ? o.w / 2 : 0), by = horiz ? o.y + (row ? o.h / 2 : 0) : o.y + i * sl + off
        const bw = horiz ? sl - 1 : o.w / 2 + 1, bh = horiz ? o.h / 2 + 1 : sl - 1
        g.fillStyle = seen(row ? '#b9a679' : '#a8956a'); rr(g, bx, by, bw, bh, 2.5); g.fill(); g.strokeStyle = 'rgba(80,64,40,.5)'; g.lineWidth = 0.8; g.stroke()
      }
    } else if (o.k === 'post' && o.post === 'aa') {
      drawAA(g, o.x, o.y)
    } else if (o.k === 'post' && o.post === 'well') {
      g.fillStyle = 'rgba(80,60,30,.3)'; g.beginPath(); g.arc(o.x + 3, o.y + 4, o.r + 2, 0, 7); g.fill()
      g.fillStyle = '#9d8d72'; g.beginPath(); g.arc(o.x, o.y, o.r + 2, 0, 7); g.fill()
      g.fillStyle = '#2f3a3a'; g.beginPath(); g.arc(o.x, o.y, o.r - 3, 0, 7); g.fill()
      g.fillStyle = 'rgba(120,170,170,.5)'; g.beginPath(); g.arc(o.x - 2, o.y - 2, 3, 0, 7); g.fill()
    } else if (o.k === 'post' && o.post === 'flag') {
      g.strokeStyle = '#3e3c34'; g.lineWidth = 2; g.beginPath(); g.moveTo(o.x, o.y + 6); g.lineTo(o.x, o.y - 22); g.stroke()
      g.fillStyle = '#6f7f3d'; g.beginPath(); g.moveTo(o.x, o.y - 22); g.lineTo(o.x + 16, o.y - 17); g.lineTo(o.x, o.y - 12); g.closePath(); g.fill()
      g.fillStyle = '#6d6a5e'; g.beginPath(); g.arc(o.x, o.y + 4, o.r, 0, 7); g.fill()
    } else if (o.k === 'post' && o.post === 'mast') {
      g.strokeStyle = 'rgba(60,48,30,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x + 90, o.y + 60); g.stroke()
      g.fillStyle = '#6d6a5e'; g.beginPath(); g.moveTo(o.x - 9, o.y + 8); g.lineTo(o.x + 9, o.y + 8); g.lineTo(o.x, o.y - 9); g.closePath(); g.fill()
      g.strokeStyle = '#3e3c34'; g.lineWidth = 1; g.stroke(); g.beginPath(); g.moveTo(o.x - 5, o.y + 2); g.lineTo(o.x + 5, o.y + 2); g.moveTo(o.x - 2, o.y - 4); g.lineTo(o.x + 2, o.y - 4); g.stroke()
      g.fillStyle = '#c0453a'; g.beginPath(); g.arc(o.x, o.y - 9, 2.2, 0, 7); g.fill()
    }
  }
  paintWoods(g, world, L)
  for (const o of world.scrubOb) {
    const S = L.scrub
    if (S.style === 'pine') { // little pine clumps
      sgc.fillStyle = S.shadow; sgc.beginPath(); sgc.arc(o.x + 4, o.y + 5, o.r * 0.95, 0, 7); sgc.fill()
      for (const [bx, by, br] of o.blobs!) {
        const x = o.x + bx, y = o.y + by, r2 = br * 1.15
        sgc.fillStyle = S.dark; sgc.beginPath()
        for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, rad = k % 2 ? r2 * 0.55 : r2; if (k) sgc.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); else sgc.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad) }
        sgc.closePath(); sgc.fill()
        sgc.fillStyle = S.light; sgc.beginPath(); sgc.arc(x - r2 * 0.25, y - r2 * 0.25, r2 * 0.35, 0, 7); sgc.fill()
      }
    } else { // round bushes
      sgc.fillStyle = S.shadow; sgc.beginPath(); sgc.arc(o.x + 3, o.y + 4, o.r * 0.95, 0, 7); sgc.fill()
      for (const [bx, by, br] of o.blobs!) {
        sgc.fillStyle = S.dark; sgc.beginPath(); sgc.arc(o.x + bx, o.y + by, br, 0, 7); sgc.fill()
        sgc.fillStyle = S.light; sgc.beginPath(); sgc.arc(o.x + bx - br * 0.3, o.y + by - br * 0.3, br * 0.5, 0, 7); sgc.fill()
      }
    }
    if (S.reeds) { // reeds poking out
      sgc.strokeStyle = S.reedColor; sgc.lineWidth = 1
      for (let k = 0; k < 8; k++) { const a = k * 2.4, d = o.r * 0.6 * ((k % 3) / 3 + 0.3), x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d; sgc.beginPath(); sgc.moveTo(x, y); sgc.lineTo(x + 2, y - 7); sgc.stroke() }
    }
  }
  return { terrain, scrubLayer }
}

/** A building, painted from above: an open one (men can go in) as walls round a floor, a solid one with its roof. */
export function drawBuilding(g: CanvasRenderingContext2D, o: { x: number; y: number; w: number; h: number; enter?: boolean; pill?: string; slit?: boolean }, L: BiomeLook) {
  if (o.pill) { if (o.slit) drawPillbox(g, o); else drawRoundPillbox(g, o); return }
  const B = L.buildings
  if (o.enter) {
    // a building men can go into: roofless walls round a floor, with a doorway on each long side
    const wall = B.openWall, t = 4
    g.fillStyle = 'rgba(80,60,30,.3)'; g.fillRect(o.x + 5, o.y + 6, o.w, o.h)
    g.fillStyle = B.openFloor; g.fillRect(o.x, o.y, o.w, o.h)
    g.strokeStyle = 'rgba(90,70,40,.25)'; g.lineWidth = 1
    for (let xx = o.x + 8; xx < o.x + o.w - 4; xx += 8) { g.beginPath(); g.moveTo(xx, o.y + t); g.lineTo(xx, o.y + o.h - t); g.stroke() }
    g.fillStyle = wall
    const door = Math.min(14, o.w * 0.3), dx = o.x + o.w / 2 - door / 2
    g.fillRect(o.x, o.y, dx - o.x, t); g.fillRect(dx + door, o.y, o.x + o.w - dx - door, t)
    g.fillRect(o.x, o.y + o.h - t, dx - o.x, t); g.fillRect(dx + door, o.y + o.h - t, o.x + o.w - dx - door, t)
    g.fillRect(o.x, o.y, t, o.h); g.fillRect(o.x + o.w - t, o.y, t, o.h)
    // windows: gaps of light in the side walls
    g.fillStyle = 'rgba(240,230,200,.55)'; for (let yy = o.y + 10; yy < o.y + o.h - 10; yy += 14) { g.fillRect(o.x + 1, yy, 2, 6); g.fillRect(o.x + o.w - 3, yy, 2, 6) }
    g.strokeStyle = 'rgba(60,46,30,.6)'; g.lineWidth = 1; g.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1)
  } else {
    g.fillStyle = 'rgba(80,60,30,.3)'; g.fillRect(o.x + 6, o.y + 7, o.w, o.h)
    if (B.solid === 'roof') {
      // a solid roof: town houses in brick and slate, swamp huts in old planks (one of four colours, by where it stands)
      const roof = B.roofs[Math.floor(Math.abs(o.x * 7 + o.y * 3)) % B.roofs.length]
      g.fillStyle = roof; g.fillRect(o.x, o.y, o.w, o.h)
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1
      const along = o.w >= o.h
      for (let k = 6; k < (along ? o.h : o.w) - 2; k += 6) { g.beginPath(); if (along) { g.moveTo(o.x + 2, o.y + k); g.lineTo(o.x + o.w - 2, o.y + k) } else { g.moveTo(o.x + k, o.y + 2); g.lineTo(o.x + k, o.y + o.h - 2) } g.stroke() }
      g.strokeStyle = 'rgba(255,240,220,.25)'; g.beginPath(); if (along) { g.moveTo(o.x, o.y + o.h / 2); g.lineTo(o.x + o.w, o.y + o.h / 2) } else { g.moveTo(o.x + o.w / 2, o.y); g.lineTo(o.x + o.w / 2, o.y + o.h) } g.stroke()
      g.strokeStyle = 'rgba(40,30,20,.6)'; g.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1)
      return
    }
    g.fillStyle = B.yardWall; g.fillRect(o.x, o.y, o.w, o.h); g.fillStyle = B.yardFloor; g.fillRect(o.x + 5, o.y + 5, o.w - 10, o.h - 10)
    g.strokeStyle = 'rgba(90,66,36,.55)'; g.lineWidth = 1.2; g.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1)
    g.strokeStyle = 'rgba(120,92,56,.3)'; g.lineWidth = 1; for (let yy = o.y + 12; yy < o.y + o.h - 6; yy += 9) { g.beginPath(); g.moveTo(o.x + 6, yy); g.lineTo(o.x + o.w - 6, yy); g.stroke() }
    g.fillStyle = '#5a4128'; g.fillRect(o.x + o.w / 2 - 5, o.y + o.h - 3, 10, 3)
  }
}

/** The bare ground: its colour, soft light and dark patches, old dry washes, little strokes
 *  (wind ripples or grass stalks), a dusting of specks, then old tracks. */
function paintGround(g: CanvasRenderingContext2D, r: () => number, W: number, H: number, L: BiomeLook, T: MissionDef['terrain'], light: LightLook | null) {
  const G = L.ground
  if (light) paintBands(g, W, H, T.seed, light)
  else { g.fillStyle = G.base; g.fillRect(0, 0, W, H) }
  if (!light) for (let i = 0; i < G.patches; i++) {
    const x = r() * W, y = r() * H, rad = 60 + r() * G.patchSize, light = r() < G.patchLightShare, gr = g.createRadialGradient(x, y, 0, x, y, rad)
    gr.addColorStop(0, light ? G.patchLight : G.patchDark); gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const [a, b, c, d] of T.wadis) {
    g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y)
    g.strokeStyle = L.wash.outer; g.lineWidth = 70; g.stroke(); g.strokeStyle = L.wash.inner; g.lineWidth = 26; g.stroke()
  }
  if (G.marks !== 'none') {
    g.strokeStyle = G.markColor; g.lineWidth = G.markWidth
    for (let i = 0; i < G.markCount; i++) {
      const x = r() * W, y = r() * H, l = G.markLength + r() * G.markSpread
      g.beginPath(); g.moveTo(x, y)
      if (G.marks === 'reed') g.lineTo(x + G.markCurl, y - l); else g.quadraticCurveTo(x + l / 2, y - G.markCurl, x + l, y + 1)
      g.stroke()
    }
  }
  for (let i = 0; i < G.specks; i++) { g.fillStyle = r() < 0.5 ? G.speckDark : G.speckLight; g.fillRect(r() * W, r() * H, 1.2, 1.2) }
  for (const t of T.tracks) {
    const [a, b, c, d] = t.pts
    g.strokeStyle = L.road.trackSurface; g.lineWidth = t.w; g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y); g.stroke()
    if (t.ruts) { g.strokeStyle = L.road.mark; g.lineWidth = 1.5; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(a.x - 6, a.y); g.bezierCurveTo(b.x - 6, b.y, c.x - 6, c.y, d.x - 6, d.y); g.stroke(); g.setLineDash([]) }
  }
}

/** A low rampart: sharpened logs side by side, lashed to a rail, with earth thrown up behind them. */
function drawRampart(g: CanvasRenderingContext2D, o: { x: number; y: number; w: number; h: number }, seen: (c: string) => string) {
  const flat = o.w >= o.h, ink = '#24140a', wood = ['#8a5f36', '#7a5230', '#96693e', '#6f4a2a'].map(seen)
  g.fillStyle = seen('#6a5232'); rr(g, o.x - 4, o.y - 4, o.w + 8, o.h + 9, 6); g.fill(); g.fillStyle = seen('#83683f'); rr(g, o.x - 2, o.y - 4, o.w + 4, o.h + 5, 5); g.fill()
  g.lineJoin = 'round'
  const stake = (x: number, y: number, tx: number, ty: number, w: number, col: string) => {
    const l = Math.hypot(tx - x, ty - y), ux = (tx - x) / l, uy = (ty - y) / l, nx = -uy * w, ny = ux * w, sx = tx - ux * 5, sy = ty - uy * 5
    g.beginPath(); g.moveTo(x + nx, y + ny); g.lineTo(sx + nx, sy + ny); g.lineTo(tx, ty); g.lineTo(sx - nx, sy - ny); g.lineTo(x - nx, y - ny); g.closePath()
    g.fillStyle = col; g.fill(); g.strokeStyle = ink; g.lineWidth = 1.1; g.stroke()
    g.beginPath(); g.moveTo(sx + nx, sy + ny); g.lineTo(tx, ty); g.lineTo(sx - nx, sy - ny); g.closePath(); g.fillStyle = seen('#e0bd86'); g.fill(); g.stroke()
  }
  if (flat) { // a row across the map: its logs stand side by side, tied to a rail
    const n = Math.max(2, Math.round(o.w / 6.5)), step = o.w / n, y = o.y + o.h - 8
    for (let i = 0; i < n; i++) { const x = o.x + (i + 0.5) * step; stake(x, o.y + o.h, x, o.y + o.h - 19 - ((i * 7) % 3) * 1.6, step * 0.47, wood[i % 4]) }
    g.fillStyle = ink; g.fillRect(o.x - 1, y - 0.8, o.w + 2, 4.4); g.fillStyle = wood[2]; g.fillRect(o.x, y, o.w, 2.8); g.fillStyle = seen('#c9b27a'); for (let i = 1; i < n; i += 3) g.fillRect(o.x + i * step - 1.2, y - 1, 2.4, 4.8)
  } else { // a row up the map: stakes crossed over a long beam, points out both ways
    const n = Math.max(2, Math.round(o.h / 11)), step = o.h / n, x = o.x + o.w / 2
    for (let i = 0; i < n; i++) { const y = o.y + (i + 0.5) * step + 4; stake(x + 9, y + 3, x - 14, y - 10, 2, wood[i % 4]) }
    g.fillStyle = ink; g.fillRect(x - 3, o.y - 3, 6, o.h + 6); g.fillStyle = wood[2]; g.fillRect(x - 2, o.y - 2, 4, o.h + 4)
    for (let i = 0; i < n; i++) { const y = o.y + (i + 0.5) * step + 4; stake(x - 9, y + 3, x + 14, y - 10, 2, wood[(i + 1) % 4]); g.fillStyle = seen('#c9b27a'); g.fillRect(x - 2.4, y - 4, 4.8, 2.2) }
  }
}
/** The trees of thick woods, one to every piece, those further down the map in front. */
function paintWoods(g: CanvasRenderingContext2D, world: World, B: BiomeLook) {
  const trees = world.ob.filter(o => o.k === 'wood').sort((a, b) => a.y - b.y); if (!trees.length) return
  const r = mulberry32(trees.length), { dark, light } = B.scrub, crown = (x: number, y: number, rad: number, turn: number) => {
    g.beginPath(); for (let i = 0; i < 18; i++) { const a = turn + (i / 18) * 6.283, d = rad * (i % 2 ? 0.86 : 1.05); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.92) } g.closePath()
  }
  g.lineJoin = 'round'
  for (const o of trees) {
    const big = o.r > 10, x = o.x + (r() - 0.5) * (big ? 17 : 5), y = o.y - 4 + (r() - 0.5) * (big ? 17 : 5), rad = o.r * (big ? 0.95 + r() * 0.55 : 1 + r() * 0.5), t = r() * 6
    crown(x, y, rad + 1.6, t); g.fillStyle = '#18230f'; g.fill()
    crown(x, y, rad, t); g.fillStyle = '#2f4d20'; g.fill(); g.fillStyle = dark; g.globalAlpha = 0.35 + r() * 0.5; g.fill(); g.globalAlpha = 1
    crown(x - rad * 0.22, y - rad * 0.25, rad * 0.62, t + 1); g.fillStyle = light; g.globalAlpha = 0.6; g.fill()
    crown(x - rad * 0.36, y - rad * 0.4, rad * 0.26, t + 2); g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1
  }
}

type Paint = NonNullable<MissionDef['terrain']['paint']>
/** The painted map: town ground, marsh, lakes, rivers, roads and streets, then fords and bridges. */
function paintMap(g: CanvasRenderingContext2D, r: () => number, P: Paint, B: BiomeLook) {
  const path = (pts: { x: number; y: number }[], close: boolean) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); if (close) g.closePath() }
  const line = (pts: { x: number; y: number }[], w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; path(pts, false); g.stroke() }
  const box = (pts: { x: number; y: number }[]) => { const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } }
  g.lineCap = 'round'; g.lineJoin = 'round'
  const water = [B.water.edge, B.water.body, B.water.ripple]
  // a dry wash: a wide pale band, looks only
  for (const L of P.lines.filter(l => l.k === 'wadi')) {
    if (L.pts.length < 2) continue
    line(L.pts, L.w, B.wash.outer); line(L.pts, L.w * 0.37, B.wash.inner)
  }
  for (const A of P.areas.filter(a => a.k === 'paved')) {
    if (A.pts.length < 3) continue
    g.save(); path(A.pts, true); g.fillStyle = B.paved.fill; g.fill(); g.clip()
    const b = box(A.pts); g.strokeStyle = 'rgba(80,76,70,.25)'; g.lineWidth = 1
    for (let x = b.x0; x < b.x1; x += 24) { g.beginPath(); g.moveTo(x, b.y0); g.lineTo(x, b.y1); g.stroke() }
    for (let y = b.y0; y < b.y1; y += 24) { g.beginPath(); g.moveTo(b.x0, y); g.lineTo(b.x1, y); g.stroke() }
    for (let i = 0; i < (b.x1 - b.x0) * (b.y1 - b.y0) / 60; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,66,60,.25)' : 'rgba(235,230,220,.3)'; g.fillRect(b.x0 + r() * (b.x1 - b.x0), b.y0 + r() * (b.y1 - b.y0), 1.3, 1.3) }
    g.restore(); path(A.pts, true); g.strokeStyle = 'rgba(80,76,70,.5)'; g.lineWidth = 1.5; g.stroke()
  }
  for (const A of P.areas.filter(a => a.k === 'marsh')) {
    if (A.pts.length < 3) continue
    g.save(); path(A.pts, true); g.fillStyle = B.marsh.fill; g.fill(); g.clip()
    const b = box(A.pts), n = (b.x1 - b.x0) * (b.y1 - b.y0) / 900
    for (let i = 0; i < n; i++) { const x = b.x0 + r() * (b.x1 - b.x0), y = b.y0 + r() * (b.y1 - b.y0); g.fillStyle = B.marsh.pools; g.beginPath(); g.ellipse(x, y, 6 + r() * 14, 3 + r() * 6, r() * 0.6 - 0.3, 0, 7); g.fill() }
    g.strokeStyle = B.marsh.reeds; g.lineWidth = 1
    for (let i = 0; i < n * 5; i++) { const x = b.x0 + r() * (b.x1 - b.x0), y = b.y0 + r() * (b.y1 - b.y0); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1.5, y - 6); g.moveTo(x + 2, y); g.lineTo(x + 3, y - 5); g.stroke() }
    g.restore(); path(A.pts, true); g.strokeStyle = 'rgba(60,70,40,.35)'; g.lineWidth = 3; g.stroke()
  }
  // the high ground along clifftops goes under the water: rivers, lakes and ravines cut through it
  for (const L of P.lines.filter(l => l.k === 'cliff')) if (L.pts.length >= 2) drawCliff(g, r, L.pts, L.w, B, 'top')
  for (const A of P.areas.filter(a => a.k === 'water')) {
    if (A.pts.length < 3) continue
    path(A.pts, true); g.strokeStyle = water[0]; g.lineWidth = 14; g.stroke(); g.fillStyle = water[1]; g.fill()
    g.save(); path(A.pts, true); g.clip(); const b = box(A.pts); g.strokeStyle = water[2]; g.lineWidth = 1.2
    for (let i = 0; i < (b.x1 - b.x0) * (b.y1 - b.y0) / 1500; i++) { const x = b.x0 + r() * (b.x1 - b.x0), y = b.y0 + r() * (b.y1 - b.y0); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 3, x + 12, y); g.stroke() }
    g.restore()
  }
  for (const L of P.lines.filter(l => l.k === 'river')) {
    if (L.pts.length < 2) continue
    line(L.pts, L.w + 16, water[0]); line(L.pts, L.w, water[1]); line(L.pts, L.w * 0.3, water[2])
  }
  // a ravine: a rocky cut with a thin stream at the bottom
  const cut = [B.ravine.rim, B.ravine.wall, B.ravine.floor, B.ravine.stream]
  for (const L of P.lines.filter(l => l.k === 'ravine')) {
    if (L.pts.length < 2) continue
    line(L.pts, L.w * 1.6, cut[0]); line(L.pts, L.w * 1.2, cut[1]); line(L.pts, L.w * 0.85, cut[2]); line(L.pts, Math.max(3, L.w * 0.2), cut[3])
  }
  for (const L of P.lines.filter(l => l.k === 'road')) {
    if (L.pts.length < 2) continue
    const R = B.road
    if (L.track) { line(L.pts, L.w * 2, R.trackEdge); line(L.pts, L.w, R.trackSurface) }
    else if (R.style === 'street') { line(L.pts, L.w + 6, R.edge); line(L.pts, L.w, R.surface); g.setLineDash([8, 9]); line(L.pts, 1.4, R.mark); g.setLineDash([]) }
    else if (R.style === 'packed') { line(L.pts, L.w * 2, R.edge); line(L.pts, L.w * 1.3, R.surface); g.setLineDash([5, 6]); line(L.pts, 1.4, R.mark); g.setLineDash([]) }
    else if (R.style === 'causeway') { line(L.pts, L.w + 8, R.edge); line(L.pts, L.w, R.surface); g.setLineDash([4, 5]); line(L.pts.map(p => ({ x: p.x - 4, y: p.y })), 1.5, R.mark); g.setLineDash([]) }
    else if (R.style === 'cobbles') { // kerb, then rows of set stones: each narrower stroke covers all but the outer row of the one before
      line(L.pts, L.w + 7, R.edge); g.lineCap = 'butt'
      for (let w = L.w, k = 0; w > 0; w -= 8, k++) { line(L.pts, w, R.mark); g.setLineDash([5.4, 1.4]); g.lineDashOffset = k * 3.1; line(L.pts, Math.max(0.5, w - 1.4), R.surface); g.setLineDash([]); g.lineDashOffset = 0 }
      g.lineCap = 'round'
    } else { line(L.pts, L.w + 6, R.edge); line(L.pts, L.w, R.surface) }
  }
  // hills over roads: a road climbs over the hill and is lit and shaded with it
  for (const A of P.areas.filter(a => a.k === 'hill')) if (A.pts.length > 2) drawHill(g, r, A.pts, hillCuts(P), B)
  // cliffs over roads: a road drawn into a cliff stops at it
  for (const L of P.lines.filter(l => l.k === 'cliff')) if (L.pts.length >= 2) drawCliff(g, r, L.pts, L.w, B, 'face')
  for (const c of P.crossings) if (!c.blow && !c.broken && !c.live) drawCrossing(g, c, B)
  for (const q of P.props ?? []) drawProp(g, q, B) // everyday objects, last: scenery only
}
/** A hill: ground stepping up to a pale top, each step with a shaded earth bank on the side facing us (the
 *  table's tilt, like the cliffs, but no rock: rock means nobody climbs it) and a lit rim. See-through, so
 *  whatever is painted under it climbs over it; a river, ravine or lake carves a valley through it instead. Its foot is the outline drawn in the lab: inside it is high ground. */
function drawHill(g: CanvasRenderingContext2D, r: () => number, dots: { x: number; y: number }[], cuts: Cut[], B: BiomeLook) {
  const pts = roundOff(dots), S = 7, STEP = 26, RISE = 13, LOW = 40 // LOW: the height of the outline itself (outlines() wants no heights below 0)
  const x0 = Math.min(...pts.map(p => p.x)) - S * 3, y0 = Math.min(...pts.map(p => p.y)) - S * 3
  const cols = Math.ceil((Math.max(...pts.map(p => p.x)) - x0) / S) + 4, rows = Math.ceil((Math.max(...pts.map(p => p.y)) - y0) / S) + 4
  // how far each spot is inside the outline, a little uneven so the ledges aren't copies of each other
  const h = new Float32Array(cols * rows), near = cutsNear(pts, cuts); let top = 0
  const a1 = r() * 6, a2 = r() * 6
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p = { x: x0 + i * S, y: y0 + j * S }; let d = hillHeight(p, pts, near)
    if (d > 0) d += Math.min(d, STEP) * 0.3 * Math.sin(p.x / 47 + a1) * Math.cos(p.y / 39 + a2)
    h[j * cols + i] = Math.max(0, d + LOW); top = Math.max(top, d)
  }
  // the outline of the ground above `level`, `up` px up the screen; its corners go into `edge`
  const trace = (level: number, up: number, edge: number[][][] = []) => {
    const path = new Path2D()
    for (const loop of outlines(h, cols, rows, level + LOW)) {
      const q = loop.map(([x, y]) => [x0 + x * S, y0 + y * S - up]), z = q.length
      edge.push(q); path.moveTo((q[z - 1][0] + q[0][0]) / 2, (q[z - 1][1] + q[0][1]) / 2)
      for (let i = 0; i < z; i++) { const a = q[i], b = q[(i + 1) % z]; path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }
      path.closePath()
    }
    return path
  }
  /** fill `what`, moved, in each of these ways, but not where it stood (one clip for them all: a clip is the slow part) */
  const around = (what: Path2D, ...coats: { moves: [number, number][]; col: string }[]) => {
    g.save(); const all = new Path2D(); all.rect(x0 - 99, y0 - 99, cols * S + 198, rows * S + 198); all.addPath(what); g.clip(all, 'evenodd')
    for (const { moves, col } of coats) { const sum = new Path2D(); for (const [x, y] of moves) sum.addPath(what, new DOMMatrix([1, 0, 0, 1, x, y])); g.fillStyle = col; g.fill(sum, 'nonzero') }
    g.restore()
  }
  const down = (n: number): [number, number][] => { const k = Math.ceil(n / 4); return Array.from({ length: k }, (_, i) => [0, (n * (i + 1)) / k]) } // a copy every 4 px or less: painting each one is slow
  const ledges = clamp(Math.floor((top * 0.7) / STEP) + 1, 1, 3), foot = trace(0, 0)
  around(foot, { moves: [[6, 5], [12, 10], [18, 15], [24, 20]], col: B.cliff.shadow }) // its shadow on the low ground
  // one pale colour all over, hiding the ground's own light and dark patches: only a hill is this plain
  g.fillStyle = 'rgba(255,246,220,.3)'; g.fill(foot, 'evenodd')
  for (let k = 0; k < ledges; k++) {
    const edge: number[][][] = [], P = trace(k * STEP, k * RISE, edge)
    around(P, { moves: down(RISE), col: 'rgba(58,34,24,.62)' }, { moves: down(RISE * 0.4), col: 'rgba(34,20,20,.4)' }) // the bank, darkest under its rim
    const x1 = x0 + cols * S, y1 = y0 + rows * S, last = k === ledges - 1
    // little gullies down the bank, from each place the rim passes on its lower side
    g.fillStyle = 'rgba(44,28,26,.3)'
    for (let x = x0; x < x1; x += 7 + r() * 16) {
      const ys: number[] = []
      for (const q of edge) q.forEach((b, i) => { const a = q[(i || q.length) - 1]; if ((a[0] > x) !== (b[0] > x)) ys.push(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])) })
      ys.sort((a, b) => a - b).forEach((y, i) => { if (i % 2) g.fillRect(x, y, 1.2, RISE + 4) })
    }
    // the slopes: lit toward the sun, in shade away from it; the top is pale all over
    const q = g.createLinearGradient(x0, y0, x1, y1), sun = 'rgba(255,246,220,'
    q.addColorStop(0.1, sun + '.2)'); q.addColorStop(0.5, sun + (last ? '.17)' : '.05)')); q.addColorStop(0.9, last ? sun + '.1)' : 'rgba(20,16,30,.16)')
    g.fillStyle = q; g.fill(P, 'evenodd')
    g.lineWidth = 1.6; g.strokeStyle = sun + '.55)'; g.stroke(P) // the lit rim
  }
}
/** A cliff, painted in two goes: the high ground along its edge ('top', under any water), then the rock ('face').
 *  The high ground is a raised shelf, seen at the table's tilt like the upright soldiers, so its
 *  rock face hangs down the screen from a crisp lip, with ledges and cracks, a shadow and fallen boulders
 *  at the foot. The high side is on the left going from the first dot to the last. Each ground type has
 *  its own rock and its own touch: snow on the lip, moss in the swamp, broken brick in town, drifted sand. */
function drawCliff(g: CanvasRenderingContext2D, r: () => number, pts: { x: number; y: number }[], w: number, B: BiomeLook, part: 'top' | 'face') {
  const C = B.cliff, snow = C.touch === 'snow', swamp = C.touch === 'moss', town = C.touch === 'brick', sand = C.touch === 'sand'
  // [lip, light ledge, face, crack, shadow, boulder]
  const c = [C.lip, C.ledge, C.face, C.crack, C.shadow, C.boulder]
  const seg: { x: number; y: number; nx: number; ny: number; dx: number; dy: number; l: number }[] = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    seg.push({ x: a.x, y: a.y, dx: (b.x - a.x) / l, dy: (b.y - a.y) / l, nx: (b.y - a.y) / l, ny: -(b.x - a.x) / l, l })
  }
  // the line pushed d px toward the high side
  const off = (d: number) => pts.map((p, i) => {
    const A = seg[Math.max(0, i - 1)], B = seg[Math.min(seg.length - 1, i)]
    let nx = A.nx + B.nx, ny = A.ny + B.ny; const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n
    const k = 1 / Math.max(0.5, nx * B.nx + ny * B.ny)
    return { x: p.x + nx * d * k, y: p.y + ny * d * k }
  })
  const line = (q: { x: number; y: number }[]) => { g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))) }
  const stroke = (q: { x: number; y: number }[], lw: number, col: string) => { g.strokeStyle = col; g.lineWidth = lw; line(q); g.stroke() }
  const strip = (top: { x: number; y: number }[], bot: { x: number; y: number }[], col: string) => { g.fillStyle = col; line(top); for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i].x, bot[i].y); g.closePath(); g.fill() }
  const jag = (q: { x: number; y: number }[], amt: number, step: number) => { const out: { x: number; y: number }[] = []; for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const t = k / n; out.push({ x: a.x + (b.x - a.x) * t + (r() - 0.5) * amt, y: a.y + (b.y - a.y) * t + (r() - 0.5) * amt }) } } return out }
  const blob = (x: number, y: number, rx: number, ry: number, col: string) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill() }
  const boulder = (cx: number, cy: number, R: number) => {
    const n = 6 + Math.floor(r() * 3), a0 = r() * 6, poly: [number, number][] = []
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2, rr = R * (0.75 + r() * 0.3); poly.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85]) }
    const path = (dx = 0, dy = 0) => { g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy))); g.closePath() }
    g.fillStyle = c[4]; path(2.5, 3.5); g.fill()
    g.fillStyle = r() < 0.5 ? c[1] : c[5]; path(); g.fill()
    g.fillStyle = c[0]; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(cx, cy); for (const [x, y] of poly) if (y < cy + R * 0.2) g.lineTo(x, y); g.closePath(); g.fill(); g.globalAlpha = 1
    g.strokeStyle = c[3]; g.lineWidth = 0.9; path(); g.stroke()
    if (snow) blob(cx - R * 0.1, cy - R * 0.45, R * 0.55, R * 0.25, 'rgba(244,248,251,.95)')
    if (swamp && r() < 0.5) blob(cx + R * 0.2, cy - R * 0.4, R * 0.4, R * 0.2, 'rgba(84,104,52,.8)')
  }
  const h = w / 2, drop = w * CLIFF_DROP
  if (part === 'top') {
    // the high ground along the top: stepped and paler toward the edge like a hill, as deep as the rule (STATS.highGround)
    for (const f of [1, 0.68, 0.36]) {
      const d = STATS.highGround.clifftop * f, q = jag(off(d), 9, 45), from = q[0], to = q[q.length - 1], edge = off(h * 0.2)
      // it comes round to the lip at both ends in a curve, not a corner
      const inner = q.filter(p => Math.hypot(p.x - from.x, p.y - from.y) > d * 0.5 && Math.hypot(p.x - to.x, p.y - to.y) > d * 0.5)
      let back = [edge[0], ...inner, edge[edge.length - 1]]
      for (let k = 0; k < 3; k++) back = [back[0], ...back.slice(1).flatMap((p, i) => { const o = back[i]; return [{ x: o.x * 0.75 + p.x * 0.25, y: o.y * 0.75 + p.y * 0.25 }, { x: o.x * 0.25 + p.x * 0.75, y: o.y * 0.25 + p.y * 0.75 }] }), back[back.length - 1]]
      strip(edge, back, 'rgba(255,246,220,.12)'); stroke(back, 1.8, 'rgba(255,246,220,.34)')
    }
    return
  }
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'
  const lip = jag(off(h * 0.2), 2.5, 5), foot = lip.map(p => ({ x: p.x + (r() - 0.5) * 4, y: p.y + drop + (r() - 0.5) * 5 }))
  const down = (q: { x: number; y: number }[], k: number) => q.map(p => ({ x: p.x, y: p.y + k }))
  strip(down(off(h * 0.2), drop), down(off(-w * 0.9), drop + 10), c[4]) // shadow on the low ground
  if (sand) strip(down(off(h * 0.2), drop + 2), down(off(-w * 0.5), drop + 6), 'rgba(214,190,140,.35)') // drifted sand at the foot
  if (swamp) strip(down(off(h * 0.2), drop + 1), down(off(-w * 0.3), drop + 4), 'rgba(48,58,40,.45)') // a wet, dark foot
  strip(lip, foot, c[2]) // the face
  // ledges across the face, lit on top, and cracks running down it
  for (const f of [0.35, 0.65]) { const L = lip.map((p, i) => ({ x: p.x, y: p.y + (foot[i].y - p.y) * f + (r() - 0.5) * 3 })); stroke(L, 2, c[1]); stroke(down(L, 1.6), 1, c[3]) }
  for (let i = 0; i < lip.length; i++) {
    const p = lip[i]; if (r() < 0.5) continue
    const len = (foot[i].y - p.y) * (0.4 + r() * 0.6)
    g.strokeStyle = r() < 0.6 ? c[3] : c[1]; g.lineWidth = 0.9 + r() * 1.4; g.beginPath(); g.moveTo(p.x, p.y + 1); g.lineTo(p.x + (r() - 0.5) * 3, p.y + len); g.stroke()
  }
  if (swamp) for (const p of lip) if (r() < 0.35) { const len = 4 + r() * drop * 0.5; g.strokeStyle = 'rgba(70,92,44,.85)'; g.lineWidth = 1.6 + r() * 1.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + (r() - 0.5) * 2, p.y + len); g.stroke() } // moss hanging down
  stroke(lip, Math.max(1.8, w * 0.1), c[0]) // the crisp lip
  if (snow) { stroke(down(jag(lip, 1.5, 4), -1.5), Math.max(3, w * 0.2), 'rgba(246,250,252,.95)'); for (const p of lip) if (r() < 0.3) blob(p.x, p.y + 3 + r() * drop * 0.3, 1.5 + r() * 2, 2 + r() * 3, 'rgba(240,246,250,.85)') } // snow on the lip, dripping down
  if (swamp) for (const p of lip) if (r() < 0.25) blob(p.x, p.y - 1, 2.5 + r() * 3, 1.6 + r() * 1.5, 'rgba(84,104,52,.85)') // moss on top
  // fallen boulders at the foot (and broken brick in town)
  for (const S of seg) for (let t = 0; t < S.l; t += w * (0.4 + r() * 0.5)) {
    const x = S.x + S.dx * t, y = S.y + S.dy * t + drop + 3 + r() * 6
    boulder(x, y, w * (0.15 + r() * 0.2))
    if (town && r() < 0.6) { g.save(); g.translate(x + (r() - 0.5) * w, y + r() * 6); g.rotate(r() * 3); g.fillStyle = r() < 0.5 ? '#8e5a44' : '#7a4c3a'; g.fillRect(-3, -1.6, 6, 3.2); g.restore() }
  }
  g.restore()
}
/** A ford or a bridge across a river (x along the river at angle c.a). */
export function drawCrossing(g: CanvasRenderingContext2D, c: { k: 'ford' | 'bridge'; x: number; y: number; r: number; a: number; stone?: boolean }, B: BiomeLook) {
  const X = B.crossing
  g.save(); g.translate(c.x, c.y); g.rotate(c.a)
  // along the river is x; the way across is y
  const across = 44
  if (c.k === 'ford') {
    g.fillStyle = X.ford; g.beginPath(); g.ellipse(0, 0, c.r + 4, across * 0.7, 0, 0, 7); g.fill()
    g.fillStyle = X.fordStones
    for (let k = -2; k <= 2; k++) for (const sx of [-c.r * 0.4, c.r * 0.4]) { g.beginPath(); g.ellipse(sx + (k % 2) * 4, k * 9, 3.5, 2.5, 0, 0, 7); g.fill() }
  } else if (c.stone) {
    // an old stone bridge: flags underfoot, a thick wall down each side
    const len = across + 40
    g.fillStyle = 'rgba(30,34,40,.35)'; g.fillRect(-c.r + 4, -len / 2 + 4, c.r * 2 + 4, len)
    g.fillStyle = '#a8a69e'; g.fillRect(-c.r, -len / 2, c.r * 2, len)
    g.strokeStyle = 'rgba(70,70,72,.55)'; g.lineWidth = 1
    for (let y = -len / 2, k = 0; y < len / 2; y += 11, k++) { g.beginPath(); g.moveTo(-c.r, y); g.lineTo(c.r, y); for (let x = -c.r + (k % 2 ? 8 : 15); x < c.r; x += 15) { g.moveTo(x, y); g.lineTo(x, Math.min(len / 2, y + 11)) } g.stroke() }
    for (const x of [-c.r - 4, c.r - 3]) { g.fillStyle = '#c6c3b8'; g.fillRect(x, -len / 2 - 3, 7, len + 6); g.strokeStyle = 'rgba(50,50,54,.8)'; g.strokeRect(x, -len / 2 - 3, 7, len + 6); for (let y = -len / 2 + 9; y < len / 2; y += 12) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y); g.stroke() } }
  } else {
    const len = across + 34
    g.fillStyle = 'rgba(30,34,40,.35)'; g.fillRect(-c.r + 4, -len / 2 + 4, c.r * 2, len)
    g.fillStyle = X.deck; g.fillRect(-c.r, -len / 2, c.r * 2, len)
    g.strokeStyle = X.planks; g.lineWidth = 1; for (let y = -len / 2 + 5; y < len / 2; y += 7) { g.beginPath(); g.moveTo(-c.r, y); g.lineTo(c.r, y); g.stroke() }
    g.fillStyle = X.rails; g.fillRect(-c.r - 2, -len / 2, 3, len); g.fillRect(c.r - 1, -len / 2, 3, len)
  }
  g.restore()
}

/** The flak gun on its mount, swung to `aim` (radians): round base, seat, twin barrels. A wreck when `dead`. */
export function drawFlakGun(g: CanvasRenderingContext2D, x: number, y: number, aim: number, dead: boolean) {
  g.fillStyle = dead ? '#3a3a30' : '#4f5536'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.strokeStyle = '#262a1a'; g.lineWidth = 1.2; g.stroke()
  g.save(); g.translate(x, y); g.rotate(dead ? aim + 0.9 : aim)
  g.fillStyle = dead ? '#3f3f34' : '#5c6440'; g.fillRect(-4, -5, 10, 10); g.strokeRect(-4, -5, 10, 10)
  for (const off of [-3, 3]) {
    const len = dead && off > 0 ? 11 : 22 // a wreck: one barrel snapped off
    g.fillStyle = dead ? '#2c2c24' : '#3a3f28'; g.fillRect(4, off - 1.3, len, 2.6); if (!dead || off < 0) { g.fillStyle = '#262a1a'; g.fillRect(len + 2, off - 1.8, 4, 3.6) }
  }
  g.restore()
}

/** A pillbox that fires all round, from above: a round concrete drum under a round cap, with the dark gun slit running
 *  the whole way round between them. No front and no back, so it can't be mistaken for the one-way kind. */
function drawRoundPillbox(g: CanvasRenderingContext2D, o: { x: number; y: number; w: number; h: number }) {
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2, rx = o.w / 2, ry = o.h / 2 + 2
  const disc = (dx: number, dy: number, ins: number) => { g.beginPath(); g.ellipse(cx + dx, cy + dy, rx - ins, ry - ins, 0, 0, Math.PI * 2) }
  g.fillStyle = 'rgba(60,50,30,.35)'; disc(5, 6, 0); g.fill()
  g.fillStyle = '#9e998c'; disc(0, 0, 0); g.fill(); g.strokeStyle = 'rgba(40,36,30,.75)'; g.lineWidth = 1.2; g.stroke()
  g.fillStyle = '#1e1b16'; disc(0, 0, 3); g.fill() // the slit
  g.fillStyle = '#aaa597'; disc(0, -0.5, 6.5); g.fill()
  const gr = g.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h); gr.addColorStop(0, 'rgba(255,250,235,.35)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,26,20,.3)'); g.fillStyle = gr; g.fill()
  // a hatch in the middle of the cap, and a crack
  g.strokeStyle = 'rgba(40,36,30,.5)'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy - 0.5, 4.5, 3.6, 0, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = 'rgba(50,44,36,.45)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx + 7, cy + 4); g.lineTo(cx + 10, cy + 2); g.lineTo(cx + 12, cy + 3); g.stroke()
}

/** A pillbox that only fires out of its front, from above: a squat concrete bunker dug into a bank of earth that buries
 *  its back and sides, with a dark gun slit in the front (south) wall and the ground in front scraped bare in a fan. */
function drawPillbox(g: CanvasRenderingContext2D, o: { x: number; y: number; w: number; h: number }) {
  // the bare fan: which way it fires, as wide as its field of fire
  const fx = o.x + o.w / 2, fy = o.y + o.h - 6, A = STATS.pillbox.arc, R = 62
  const fan = g.createRadialGradient(fx, fy, 10, fx, fy, R); fan.addColorStop(0, 'rgba(244,230,190,.75)'); fan.addColorStop(0.6, 'rgba(244,230,190,.45)'); fan.addColorStop(1, 'rgba(244,230,190,0)')
  g.fillStyle = fan; g.beginPath(); g.moveTo(fx, fy); g.arc(fx, fy, R, Math.PI / 2 - A, Math.PI / 2 + A); g.closePath(); g.fill()
  // the bank of earth: a horseshoe, open to the front
  const bank = (dx: number, dy: number, out: number) => { const L = o.x - out + dx, Rt = o.x + o.w + out + dx, T = o.y - out + dy, B = o.y + o.h - 4 + dy, k = 16; g.beginPath(); g.moveTo(L - 2, B); g.lineTo(L, T + k); g.quadraticCurveTo(L + 2, T, L + k + 4, T); g.lineTo(Rt - k - 4, T); g.quadraticCurveTo(Rt - 2, T, Rt, T + k); g.lineTo(Rt + 2, B); g.lineTo(o.x + o.w - 2 + dx, B); g.lineTo(o.x + 2 + dx, B); g.closePath() }
  g.fillStyle = 'rgba(60,50,30,.3)'; bank(4, 5, 11); g.fill()
  g.fillStyle = '#6f5a3a'; bank(0, 0, 11); g.fill(); g.strokeStyle = 'rgba(50,38,22,.7)'; g.lineWidth = 1.2; g.stroke()
  g.fillStyle = '#846c48'; bank(0, 0, 6); g.fill()
  const { x, y, w, h } = o, c = 7, t = 6
  const oct = (dx: number, dy: number, ins: number) => { const X = x + ins + dx, Y = y + ins + dy, W = w - ins * 2, H = h - ins * 2, k = Math.max(2, c - ins * 0.6); g.beginPath(); g.moveTo(X + k, Y); g.lineTo(X + W - k, Y); g.lineTo(X + W, Y + k); g.lineTo(X + W, Y + H - k); g.lineTo(X + W - k, Y + H); g.lineTo(X + k, Y + H); g.lineTo(X, Y + H - k); g.lineTo(X, Y + k); g.closePath() }
  g.fillStyle = 'rgba(60,50,30,.35)'; oct(5, 6, 0); g.fill()
  g.fillStyle = '#9e998c'; oct(0, 0, 0); g.fill()
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(255,250,235,.28)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,26,20,.3)'); g.fillStyle = gr; oct(0, 0, 0); g.fill()
  g.strokeStyle = 'rgba(40,36,30,.75)'; g.lineWidth = 1.2; oct(0, 0, 0); g.stroke()
  // the raised roof slab, a shade lighter, and the dark gun slit along the front
  g.fillStyle = '#aaa597'; oct(0, -1, t - 2); g.fill(); g.strokeStyle = 'rgba(40,36,30,.5)'; g.lineWidth = 1; g.stroke()
  g.fillStyle = 'rgba(40,36,30,.35)'; g.fillRect(x + w * 0.3, y + h * 0.35, 2, 2); g.fillRect(x + w * 0.62, y + h * 0.5, 2, 2)
  g.fillStyle = '#1e1b16'; g.fillRect(x + w * 0.18, y + h - t + 1, w * 0.64, 3.2)
  // weathering: chips and a crack
  g.strokeStyle = 'rgba(50,44,36,.45)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 4, y + 3); g.lineTo(x + 9, y + 2); g.moveTo(x + w - 4, y + h - 9); g.lineTo(x + w - 2, y + h - 4); g.stroke()
}

/** A flak gun's pit: a sandbag ring round a dirt floor. The gun itself is drawn live (it turns), by the renderer. */
function drawAA(g: CanvasRenderingContext2D, x: number, y: number) {
  const R = STATS.flak.size, n = 12
  g.fillStyle = 'rgba(60,50,30,.3)'; g.beginPath(); g.arc(x + 4, y + 5, R + 4, 0, 7); g.fill()
  g.fillStyle = '#8f7f5c'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill() // dirt floor
  for (let i = 0; i < n; i++) {
    if (i === 3) continue // a gap to walk in at the back
    const a = (i / n) * Math.PI * 2 - Math.PI / 2, bx = x + Math.cos(a) * R, by = y + Math.sin(a) * R
    g.save(); g.translate(bx, by); g.rotate(a + Math.PI / 2); g.fillStyle = i % 2 ? '#b9a679' : '#a8956a'; rr(g, -6, -4, 12, 8, 3); g.fill(); g.strokeStyle = 'rgba(80,64,40,.55)'; g.lineWidth = 0.8; g.stroke(); g.restore()
  }
}

/** Barbed wire: coils of wire draped between wooden X-frame trestles, standing up off the ground like the
 *  soldiers do. One stretch at a time (a = one end, b = the other; w = how thick the wire line is). A cut
 *  or flattened stretch (down) leaves the trestles knocked flat and loose sprung ends of wire on the ground.
 *  The shapes are worked out once per stretch and kept. sc: the zoom (lines stay visible zoomed out). */
const wireShapes = new WeakMap<object, { shadow: Path2D; coil: Path2D; glint: Path2D; posts: Path2D; flat: Path2D; loose: Path2D }>()
export function drawWire(g: CanvasRenderingContext2D, s: { a: { x: number; y: number }; b: { x: number; y: number }; w: number }, down: boolean, B: BiomeLook, sc = 1) {
  let P = wireShapes.get(s)
  if (!P) {
    const r = mulberry32(Math.round(s.a.x * 7 + s.a.y * 13 + s.b.x * 3))
    const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux
    const h = Math.max(7, s.w * 0.85), half = Math.max(4, s.w * 0.5)
    const shadow = new Path2D(), coil = new Path2D(), glint = new Path2D(), posts = new Path2D(), flat = new Path2D(), loose = new Path2D()
    // the shadow on the ground under the coils
    shadow.moveTo(s.a.x + nx * half * 0.6 + 2, s.a.y + ny * half * 0.6 + 2); shadow.lineTo(s.b.x + nx * half * 0.6 + 2, s.b.y + ny * half * 0.6 + 2)
    shadow.lineTo(s.b.x - nx * half * 0.6 + 2, s.b.y - ny * half * 0.6 + 2); shadow.lineTo(s.a.x - nx * half * 0.6 + 2, s.a.y - ny * half * 0.6 + 2); shadow.closePath()
    // the coils: rings round the line, standing up (seen at the table's tilt they lean back up the screen)
    const step = 3.2, n = Math.max(2, Math.round(len / step))
    for (let i = 0; i <= n; i++) {
      const t = i / n, cx = s.a.x + dx * t, cy = s.a.y + dy * t - h * 0.45 + (r() - 0.5) * 1.2, ry = h * 0.5 * (0.85 + r() * 0.25)
      const ang = Math.atan2(uy, ux), rx = step * 0.9
      coil.moveTo(cx + Math.cos(ang) * rx, cy + Math.sin(ang) * rx); coil.ellipse(cx, cy, rx, ry + Math.abs(ny) * half * 0.3, ang, 0, Math.PI * 2)
      if (r() < 0.35) { const gx = cx - nx * ry * 0.6, gy = cy - ny * ry * 0.6 - Math.abs(ux) * ry * 0.55; glint.moveTo(gx, gy); glint.lineTo(gx + ux * 2, gy + uy * 2) }
    }
    // the X-frames at both ends: two stakes crossed, feet apart across the line, standing up
    for (const p of [s.a, s.b]) {
      // seen from the front at the table's tilt: the X always spreads across the screen, its top above the coils
      const fx = Math.max(4, half * 0.75), top = p.y - h * 1.25
      posts.moveTo(p.x - fx, p.y + 1); posts.lineTo(p.x + fx * 0.8, top)
      posts.moveTo(p.x + fx, p.y + 1); posts.lineTo(p.x - fx * 0.8, top)
      // knocked flat: the same X lying on the ground, askew
      const a0 = r() * 3, L = h * 0.55
      for (const da of [0.6, -0.6]) { const a = a0 + da; flat.moveTo(p.x - Math.cos(a) * L, p.y - Math.sin(a) * L * 0.8); flat.lineTo(p.x + Math.cos(a) * L, p.y + Math.sin(a) * L * 0.8) }
    }
    // cut: sprung, tangled ends lying on the ground near each end, a few strands dragged into the gap
    for (const [p, dir] of [[s.a, 1], [s.b, -1]] as const) {
      for (let k = 0; k < 3; k++) {
        let x = p.x + (r() - 0.5) * 3, y = p.y + (r() - 0.5) * 3; loose.moveTo(x, y)
        const reach = len * (0.2 + r() * 0.25)
        for (let j = 1; j <= 5; j++) { x += ux * dir * reach / 5 + (r() - 0.5) * half * 0.9; y += uy * dir * reach / 5 + (r() - 0.5) * half * 0.9; loose.lineTo(x, y) }
      }
    }
    P = { shadow, coil, glint, posts, flat, loose }; wireShapes.set(s, P)
  }
  const lw = (px: number) => Math.max(px, (px * 0.8) / Math.max(0.2, sc))
  const wood = B.wire.posts, wire = B.wire.wire
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'
  if (down) {
    g.strokeStyle = wire; g.lineWidth = lw(0.8); g.globalAlpha = 0.85; g.stroke(P.loose); g.globalAlpha = 1
    g.strokeStyle = wood; g.lineWidth = lw(1.8); g.stroke(P.flat)
  } else {
    g.fillStyle = 'rgba(30,26,18,.22)'; g.fill(P.shadow)
    g.strokeStyle = wood; g.lineWidth = lw(2.4); g.stroke(P.posts)
    g.strokeStyle = wire; g.lineWidth = lw(0.75); g.stroke(P.coil)
    g.strokeStyle = 'rgba(225,222,210,.7)'; g.lineWidth = lw(0.6); g.stroke(P.glint)
  }
  g.restore()
}

/** Tank traps: steel hedgehogs, three angle-iron girders welded crossed, standing up off the ground like the
 *  soldiers do (seen at the table's tilt). Staggered in two loose rows along each stretch (a = one end,
 *  b = the other; w = how thick the line is). Blown (down): girders tumbled flat and bent, on scorched ground.
 *  The shapes are worked out once per stretch and kept. sc: the zoom (lines stay visible zoomed out). */
const trapShapes = new WeakMap<object, { shadow: Path2D; dark: Path2D; lit: Path2D; rust: Path2D; flat: Path2D }>()
export function drawTraps(g: CanvasRenderingContext2D, s: { a: { x: number; y: number }; b: { x: number; y: number }; w: number }, down: boolean, B: BiomeLook, sc = 1) {
  let P = trapShapes.get(s)
  if (!P) {
    const r = mulberry32(Math.round(s.a.x * 11 + s.a.y * 5 + s.b.y * 3))
    const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len
    const h = Math.max(11, s.w * 1.05), n = Math.max(2, Math.round(len / (h * 1.1)))
    const shadow = new Path2D(), dark = new Path2D(), lit = new Path2D(), rust = new Path2D(), flat = new Path2D()
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, off = (i % 2 ? 1 : -1) * s.w * 0.22 + (r() - 0.5) * 2
      const bx = s.a.x + dx * t + nx * off, by = s.a.y + dy * t + ny * off, hh = h * (0.9 + r() * 0.2)
      const cx = bx, cy = by - hh * 0.45, tw = (r() - 0.5) * 0.35
      shadow.ellipse(bx + 2, by + 1.5, hh * 0.62, hh * 0.24, 0, 0, Math.PI * 2)
      // three girders through the middle: two crossed in an X, one pointing at you (short, foreshortened)
      const beams: [number, number, number, number][] = [
        [-0.58, 0.5, 0.58, -0.5], [0.58, 0.5, -0.58, -0.5], [-0.12, -0.62, 0.12, 0.42],
      ].map(([x1, y1, x2, y2]) => { const c = Math.cos(tw), sn = Math.sin(tw); return [cx + (x1 * c - y1 * sn) * hh, cy + (x1 * sn + y1 * c) * hh, cx + (x2 * c - y2 * sn) * hh, cy + (x2 * sn + y2 * c) * hh] })
      for (const [x1, y1, x2, y2] of beams) { dark.moveTo(x1, y1); dark.lineTo(x2, y2); lit.moveTo(x1 - 0.6, y1 - 0.8); lit.lineTo((x1 + x2) / 2 - 0.6, (y1 + y2) / 2 - 0.8) }
      // rust streaks at the welded middle and the feet
      rust.moveTo(cx - 1.2, cy); rust.lineTo(cx + 1.2, cy + 1.2)
      rust.moveTo(beams[0][0], beams[0][1] - 1); rust.lineTo(beams[0][0] + 1, beams[0][1])
      // blown: two or three bent girders lying flat, askew
      for (let k = 0; k < 2 + (r() < 0.5 ? 1 : 0); k++) {
        const a = r() * Math.PI, L = hh * (0.45 + r() * 0.3), ox = bx + (r() - 0.5) * hh * 0.8, oy = by + (r() - 0.5) * hh * 0.5
        flat.moveTo(ox - Math.cos(a) * L, oy - Math.sin(a) * L * 0.6); flat.lineTo(ox + (r() - 0.5) * 2, oy + (r() - 0.5) * 2); flat.lineTo(ox + Math.cos(a + 0.5) * L * 0.8, oy + Math.sin(a + 0.5) * L * 0.5)
      }
    }
    P = { shadow, dark, lit, rust, flat }; trapShapes.set(s, P)
  }
  const lw = (px: number) => Math.max(px, (px * 0.8) / Math.max(0.2, sc))
  const steel = B.traps.steel, light = B.traps.shine
  g.save(); g.lineCap = 'butt'; g.lineJoin = 'miter'
  if (down) {
    g.strokeStyle = steel; g.lineWidth = lw(2); g.globalAlpha = 0.9; g.stroke(P.flat); g.globalAlpha = 1
    g.strokeStyle = 'rgba(110,70,45,.6)'; g.lineWidth = lw(0.9); g.stroke(P.flat)
  } else {
    g.fillStyle = 'rgba(30,26,18,.25)'; g.fill(P.shadow)
    g.strokeStyle = steel; g.lineWidth = lw(3.2); g.stroke(P.dark)
    g.strokeStyle = light; g.lineWidth = lw(1); g.stroke(P.lit)
    g.strokeStyle = 'rgba(120,72,40,.8)'; g.lineWidth = lw(1); g.stroke(P.rust)
  }
  g.restore()
}
