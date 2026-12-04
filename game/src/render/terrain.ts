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
  const T = m.terrain, snow = T.biome === 'alpine'
  if (snow) paintSnow(g, r, T, W, H)
  else {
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
  }
  const tp = T.tape
  if (tp.w) {
    g.strokeStyle = snow ? 'rgba(70,82,100,.55)' : 'rgba(120,96,50,.55)'; g.lineWidth = 2; g.setLineDash([10, 6]); g.strokeRect(tp.x, tp.y, tp.w, tp.h); g.setLineDash([])
    g.fillStyle = snow ? 'rgba(60,72,90,.75)' : 'rgba(110,88,46,.7)'; g.font = '600 13px "Barlow Condensed", Arial Narrow, sans-serif'; g.fillText(tp.label, tp.x + 10, tp.y + 17)
    // parked khaki trucks at the command post
    if (!snow) for (const [x, y] of [[tp.x + tp.w / 2 - 40, tp.y + tp.h - 40], [tp.x + tp.w / 2 + 10, tp.y + tp.h - 36]]) {
      g.save(); g.translate(x, y); g.fillStyle = 'rgba(80,60,30,.3)'; g.fillRect(-9, -20, 24, 46); g.fillStyle = '#8a7444'; g.fillRect(-12, -24, 24, 46); g.fillStyle = '#cdb47b'; g.fillRect(-10, -22, 20, 26); g.fillStyle = '#e6d39e'; g.fillRect(-9, 8, 18, 11); g.fillStyle = '#3d4450'; g.fillRect(-7, 11, 14, 4); g.restore()
    }
  }
  for (const o of world.ob) {
    if (o.k === 'rock') {
      g.save(); g.translate(o.x, o.y)
      g.fillStyle = 'rgba(80,60,30,.28)'; g.beginPath(); o.poly!.forEach(([x, y], i) => (i ? g.lineTo(x + 4, y + 5) : g.moveTo(x + 4, y + 5))); g.fill()
      g.fillStyle = snow ? '#8d9196' : '#9a8a6f'; g.beginPath(); o.poly!.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill()
      const gr = g.createLinearGradient(-o.r, -o.r, o.r, o.r); gr.addColorStop(0, 'rgba(255,245,220,.35)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(50,38,20,.35)'); g.fillStyle = gr; g.fill()
      g.strokeStyle = 'rgba(70,55,35,.5)'; g.lineWidth = 1; g.stroke()
      g.strokeStyle = 'rgba(70,55,35,.35)'; g.beginPath(); g.moveTo(-o.r * 0.3, -o.r * 0.1); g.lineTo(o.r * 0.1, o.r * 0.25); g.lineTo(o.r * 0.35, o.r * 0.15); g.stroke()
      if (snow) { g.fillStyle = 'rgba(250,252,255,.85)'; g.beginPath(); g.ellipse(-o.r * 0.2, -o.r * 0.35, o.r * 0.55, o.r * 0.3, -0.3, 0, 7); g.fill() }
      g.restore()
    } else if (o.k === 'bld') {
      g.fillStyle = 'rgba(80,60,30,.3)'; g.fillRect(o.x + 6, o.y + 7, o.w, o.h)
      g.fillStyle = snow ? '#7a6550' : '#b8976a'; g.fillRect(o.x, o.y, o.w, o.h); g.fillStyle = snow ? '#f1f4f7' : '#c9a97a'; g.fillRect(o.x + 5, o.y + 5, o.w - 10, o.h - 10)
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
  for (const o of world.scrubOb) {
    if (snow) { // little pine clumps
      sgc.fillStyle = 'rgba(40,60,70,.2)'; sgc.beginPath(); sgc.arc(o.x + 4, o.y + 5, o.r * 0.95, 0, 7); sgc.fill()
      for (const [bx, by, br] of o.blobs!) {
        const x = o.x + bx, y = o.y + by, r2 = br * 1.15
        sgc.fillStyle = 'rgba(34,64,48,.9)'; sgc.beginPath()
        for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, rad = k % 2 ? r2 * 0.55 : r2; if (k) sgc.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); else sgc.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad) }
        sgc.closePath(); sgc.fill()
        sgc.fillStyle = 'rgba(240,246,250,.75)'; sgc.beginPath(); sgc.arc(x - r2 * 0.25, y - r2 * 0.25, r2 * 0.35, 0, 7); sgc.fill()
      }
      continue
    }
    sgc.fillStyle = 'rgba(70,64,30,.18)'; sgc.beginPath(); sgc.arc(o.x + 3, o.y + 4, o.r * 0.95, 0, 7); sgc.fill()
    for (const [bx, by, br] of o.blobs!) {
      sgc.fillStyle = 'rgba(96,98,48,.78)'; sgc.beginPath(); sgc.arc(o.x + bx, o.y + by, br, 0, 7); sgc.fill()
      sgc.fillStyle = 'rgba(140,138,74,.6)'; sgc.beginPath(); sgc.arc(o.x + bx - br * 0.3, o.y + by - br * 0.3, br * 0.5, 0, 7); sgc.fill()
    }
  }
  return { terrain, scrubLayer }
}

/** Snowfield, the ravine with its icy stream, the frozen ford and the slushy roads. */
function paintSnow(g: CanvasRenderingContext2D, r: () => number, T: MissionDef['terrain'], W: number, H: number) {
  g.fillStyle = '#e9eef2'; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, rad = 60 + r() * 200, light = r() < 0.55; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, light ? 'rgba(255,255,255,.6)' : 'rgba(170,186,204,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
  g.strokeStyle = 'rgba(160,178,198,.25)'; g.lineWidth = 1.4
  for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * H, l = 14 + r() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y + 1); g.stroke() }
  for (let i = 0; i < 7000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(150,168,190,.25)' : 'rgba(255,255,255,.8)'; g.fillRect(r() * W, r() * H, 1.2, 1.2) }
  g.lineCap = 'round'; g.lineJoin = 'round'
  const line = (P: { x: number; y: number }[], w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke() }
  if (T.ravine) { line(T.ravine, 84, 'rgba(120,132,150,.45)'); line(T.ravine, 62, '#5d6470'); line(T.ravine, 44, '#40464f'); line(T.ravine, 10, 'rgba(170,205,225,.8)') }
  if (T.ford) {
    const F = T.ford
    g.fillStyle = 'rgba(205,228,240,.95)'; g.beginPath(); g.ellipse(F.x, F.y, 62, 34, -0.4, 0, 7); g.fill()
    g.strokeStyle = 'rgba(140,175,200,.7)'; g.lineWidth = 1; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(F.x - 40 + k * 14, F.y - 20 + (k % 2) * 6); g.lineTo(F.x - 30 + k * 14, F.y + 18); g.stroke() }
  }
  for (const rd of T.roads ?? []) {
    if (rd.track) { line(rd.pts, rd.w * 2, 'rgba(176,186,198,.55)'); line(rd.pts, rd.w, 'rgba(200,208,216,.6)'); continue }
    line(rd.pts, rd.w * 2, 'rgba(150,140,126,.55)'); line(rd.pts, rd.w * 1.3, 'rgba(176,164,146,.7)')
    g.setLineDash([5, 6]); line(rd.pts, 1.4, 'rgba(110,98,84,.5)'); g.setLineDash([])
  }
}
