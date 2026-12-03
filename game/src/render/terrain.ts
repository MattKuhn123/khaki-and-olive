// Paints the ground once per mission: sand, wadi, tracks, tape, obstacles and the scrub layer.
import type { MissionDef } from '../missions/types'
import { mulberry32 } from '../sim/geom'
import type { World } from '../sim/world'

export const TS = 2
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}

export function paintTerrain(m: MissionDef, world: World) {
  const W = m.size.w, H = m.size.h
  const terrain = document.createElement('canvas'); terrain.width = W * TS; terrain.height = H * TS
  const scrubLayer = document.createElement('canvas'); scrubLayer.width = W * TS; scrubLayer.height = H * TS
  const g = terrain.getContext('2d')!, r = mulberry32(m.terrain.seed); g.setTransform(TS, 0, 0, TS, 0, 0)
  const sgc = scrubLayer.getContext('2d')!; sgc.setTransform(TS, 0, 0, TS, 0, 0)
  const T = m.terrain
  g.fillStyle = '#d6bf8e'; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, rad = 60 + r() * 200, light = r() < 0.5; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, light ? 'rgba(240,222,176,.35)' : 'rgba(176,146,96,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const [a, b, c, d] of T.wadis) {
    g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y)
    g.strokeStyle = 'rgba(160,130,86,.28)'; g.lineWidth = 70; g.stroke(); g.strokeStyle = 'rgba(196,170,120,.35)'; g.lineWidth = 26; g.stroke()
  }
  g.strokeStyle = 'rgba(150,120,78,.18)'; g.lineWidth = 1.2
  for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * H, l = 10 + r() * 22; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y + 1); g.stroke() }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,96,60,.22)' : 'rgba(250,236,200,.3)'; g.fillRect(r() * W, r() * H, 1.2, 1.2) }
  for (const t of T.tracks) {
    const [a, b, c, d] = t.pts
    g.strokeStyle = 'rgba(170,140,94,.45)'; g.lineWidth = t.w; g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y); g.stroke()
    if (t.ruts) { g.strokeStyle = 'rgba(130,104,66,.25)'; g.lineWidth = 1.5; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(a.x - 6, a.y); g.bezierCurveTo(b.x - 6, b.y, c.x - 6, c.y, d.x - 6, d.y); g.stroke(); g.setLineDash([]) }
  }
  const tp = T.tape
  if (tp.w) {
    g.strokeStyle = 'rgba(120,96,50,.55)'; g.lineWidth = 2; g.setLineDash([10, 6]); g.strokeRect(tp.x, tp.y, tp.w, tp.h); g.setLineDash([])
    g.fillStyle = 'rgba(110,88,46,.7)'; g.font = '600 13px "Barlow Condensed", Arial Narrow, sans-serif'; g.fillText(tp.label, tp.x + 10, tp.y + 17)
    // parked khaki trucks at the command post
    for (const [x, y] of [[tp.x + tp.w / 2 - 40, tp.y + tp.h - 40], [tp.x + tp.w / 2 + 10, tp.y + tp.h - 36]]) {
      g.save(); g.translate(x, y); g.fillStyle = 'rgba(80,60,30,.3)'; g.fillRect(-9, -20, 24, 46); g.fillStyle = '#8a7444'; g.fillRect(-12, -24, 24, 46); g.fillStyle = '#cdb47b'; g.fillRect(-10, -22, 20, 26); g.fillStyle = '#e6d39e'; g.fillRect(-9, 8, 18, 11); g.fillStyle = '#3d4450'; g.fillRect(-7, 11, 14, 4); g.restore()
    }
  }
  for (const o of world.ob) {
    if (o.k === 'rock') {
      g.save(); g.translate(o.x, o.y)
      g.fillStyle = 'rgba(80,60,30,.28)'; g.beginPath(); o.poly!.forEach(([x, y], i) => (i ? g.lineTo(x + 4, y + 5) : g.moveTo(x + 4, y + 5))); g.fill()
      g.fillStyle = '#9a8a6f'; g.beginPath(); o.poly!.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill()
      const gr = g.createLinearGradient(-o.r, -o.r, o.r, o.r); gr.addColorStop(0, 'rgba(255,245,220,.35)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(50,38,20,.35)'); g.fillStyle = gr; g.fill()
      g.strokeStyle = 'rgba(70,55,35,.5)'; g.lineWidth = 1; g.stroke()
      g.strokeStyle = 'rgba(70,55,35,.35)'; g.beginPath(); g.moveTo(-o.r * 0.3, -o.r * 0.1); g.lineTo(o.r * 0.1, o.r * 0.25); g.lineTo(o.r * 0.35, o.r * 0.15); g.stroke()
      g.restore()
    } else if (o.k === 'bld') {
      g.fillStyle = 'rgba(80,60,30,.3)'; g.fillRect(o.x + 6, o.y + 7, o.w, o.h)
      g.fillStyle = '#b8976a'; g.fillRect(o.x, o.y, o.w, o.h); g.fillStyle = '#c9a97a'; g.fillRect(o.x + 5, o.y + 5, o.w - 10, o.h - 10)
      g.strokeStyle = 'rgba(90,66,36,.55)'; g.lineWidth = 1.2; g.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1)
      g.strokeStyle = 'rgba(120,92,56,.3)'; g.lineWidth = 1; for (let yy = o.y + 12; yy < o.y + o.h - 6; yy += 9) { g.beginPath(); g.moveTo(o.x + 6, yy); g.lineTo(o.x + o.w - 6, yy); g.stroke() }
      g.fillStyle = '#5a4128'; g.fillRect(o.x + o.w / 2 - 5, o.y + o.h - 3, 10, 3)
    } else if (o.k === 'bags') {
      g.fillStyle = 'rgba(80,60,30,.25)'; g.fillRect(o.x + 3, o.y + 4, o.w, o.h)
      const horiz = o.w >= o.h, len = horiz ? o.w : o.h, n = Math.max(1, Math.round(len / 13))
      for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
        const sl = len / n, off = row ? sl / 2 : 0; if (row && i === n - 1) continue
        const bx = horiz ? o.x + i * sl + off : o.x + (row ? o.w / 2 : 0), by = horiz ? o.y + (row ? o.h / 2 : 0) : o.y + i * sl + off
        const bw = horiz ? sl - 1 : o.w / 2 + 1, bh = horiz ? o.h / 2 + 1 : sl - 1
        g.fillStyle = row ? '#b9a679' : '#a8956a'; rr(g, bx, by, bw, bh, 2.5); g.fill(); g.strokeStyle = 'rgba(80,64,40,.5)'; g.lineWidth = 0.8; g.stroke()
      }
    } else if (o.k === 'post' && o.post === 'well') {
      g.fillStyle = 'rgba(80,60,30,.3)'; g.beginPath(); g.arc(o.x + 3, o.y + 4, o.r + 2, 0, 7); g.fill()
      g.fillStyle = '#9d8d72'; g.beginPath(); g.arc(o.x, o.y, o.r + 2, 0, 7); g.fill()
      g.fillStyle = '#2f3a3a'; g.beginPath(); g.arc(o.x, o.y, o.r - 3, 0, 7); g.fill()
      g.fillStyle = 'rgba(120,170,170,.5)'; g.beginPath(); g.arc(o.x - 2, o.y - 2, 3, 0, 7); g.fill()
    } else if (o.k === 'post' && o.post === 'mast') {
      g.strokeStyle = 'rgba(60,48,30,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x + 90, o.y + 60); g.stroke()
      g.fillStyle = '#6d6a5e'; g.beginPath(); g.moveTo(o.x - 9, o.y + 8); g.lineTo(o.x + 9, o.y + 8); g.lineTo(o.x, o.y - 9); g.closePath(); g.fill()
      g.strokeStyle = '#3e3c34'; g.lineWidth = 1; g.stroke(); g.beginPath(); g.moveTo(o.x - 5, o.y + 2); g.lineTo(o.x + 5, o.y + 2); g.moveTo(o.x - 2, o.y - 4); g.lineTo(o.x + 2, o.y - 4); g.stroke()
      g.fillStyle = '#c0453a'; g.beginPath(); g.arc(o.x, o.y - 9, 2.2, 0, 7); g.fill()
    }
  }
  for (const o of world.scrubOb) {
    sgc.fillStyle = 'rgba(70,64,30,.18)'; sgc.beginPath(); sgc.arc(o.x + 3, o.y + 4, o.r * 0.95, 0, 7); sgc.fill()
    for (const [bx, by, br] of o.blobs!) {
      sgc.fillStyle = 'rgba(96,98,48,.78)'; sgc.beginPath(); sgc.arc(o.x + bx, o.y + by, br, 0, 7); sgc.fill()
      sgc.fillStyle = 'rgba(140,138,74,.6)'; sgc.beginPath(); sgc.arc(o.x + bx - br * 0.3, o.y + by - br * 0.3, br * 0.5, 0, 7); sgc.fill()
    }
  }
  return { terrain, scrubLayer }
}
