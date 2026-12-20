// Map props painted into the ground as quiet scenery, from their shape lists in data/props.ts.
// Looks only, painted once with the ground. A prop is laid out for a size of 10 and scaled to the
// size the map gives it; the ground's own colours (sand, water, reeds, snow) come from its biome look.
import type { Prop } from '../data/maps'
import { PROPS, type PropPiece } from '../data/props'
import type { GearShape } from '../data/gear'
import type { BiomeLook } from '../data/biomes'

type G = CanvasRenderingContext2D
const D = Math.PI / 180

/** A prop colour: one of the ground's own, or a CSS colour. */
export function propColor(c: string, L: BiomeLook): string {
  switch (c) {
    case 'ground': return L.ground.base
    case 'snow': return L.snowfall ? '#eef3f8' : L.ground.base
    case 'snowfall': return L.snowfall ? 'rgba(245,248,252,.75)' : 'rgba(0,0,0,0)'
    case 'water': return L.water.body
    case 'waterEdge': return L.water.edge
    case 'ripple': return L.water.ripple
    case 'pools': return L.marsh.pools
    case 'reeds': return L.marsh.reeds
    case 'shade': return 'rgba(60,46,26,.26)'
    case 'ink': return 'rgba(40,32,24,.55)'
    default: return c
  }
}

/** Paint a shape list laid out for size 10 (the caller places, turns and scales the canvas). */
export function drawPropShapes(g: G, list: GearShape[], L: BiomeLook) {
  for (const s of list) {
    const col = (d: string) => propColor(s.c ?? d, L)
    g.save(); g.globalAlpha = Math.max(0, Math.min(1, s.o ?? 1))
    const outline = (line?: number) => { if (line) { g.strokeStyle = propColor('ink', L); g.lineWidth = line; g.stroke() } }
    if (s.s === 'slab' || s.s === 'bar') {
      g.strokeStyle = col(s.s === 'bar' ? 'ink' : 'shade'); g.lineWidth = s.w; g.lineCap = s.s === 'slab' ? 'round' : 'butt'
      g.beginPath(); g.moveTo(s.a[0], s.a[1]); g.lineTo(s.b[0], s.b[1]); g.stroke()
    } else if (s.s === 'ball') { g.beginPath(); g.arc(s.p[0], s.p[1], s.r, 0, Math.PI * 2); g.fillStyle = col('shade'); g.fill(); outline(s.line) }
    else if (s.s === 'box') {
      g.beginPath(); if (s.r) g.roundRect(s.p[0], s.p[1], s.w, s.h, s.r); else g.rect(s.p[0], s.p[1], s.w, s.h)
      g.fillStyle = col('shade'); g.fill(); outline(s.line)
    } else if (s.s === 'ell') {
      g.beginPath(); g.ellipse(s.p[0], s.p[1], s.rx, s.ry, (s.rot ?? 0) * D, (s.a0 ?? 0) * D, (s.a1 ?? 360) * D)
      if (s.close) g.closePath()
      if (s.open) { g.strokeStyle = col('ink'); g.lineWidth = s.line ?? 0.1; g.stroke() } else { g.fillStyle = col('shade'); g.fill(); outline(s.line) }
    } else {
      const pts = s.pts, curve = s.curve ?? [], cubic = s.cubic ?? []
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1])
      for (let i = 1; i < pts.length; i++) {
        if (cubic.includes(i) && i + 2 < pts.length) { g.bezierCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i + 2][0], pts[i + 2][1]); i += 2 }
        else if (curve.includes(i) && i + 1 < pts.length) { g.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); i++ }
        else g.lineTo(pts[i][0], pts[i][1])
      }
      if (s.open) { g.strokeStyle = col('ink'); g.lineWidth = s.line ?? 0.1; g.stroke() } else { g.closePath(); g.fillStyle = col('shade'); g.fill(); outline(s.line) }
    }
    g.restore()
  }
}

/** Paint one prop where the map puts it. A kind this game doesn't have is left out. */
export function drawProp(g: G, p: Prop, L: BiomeLook, piece: PropPiece | undefined = PROPS[p.k]) {
  if (!piece) return
  const k = Math.max(6, p.r) / 10
  g.save(); g.translate(p.x, p.y); g.rotate(p.a * D); g.scale(k, k)
  drawPropShapes(g, piece.shapes, L)
  g.restore()
}
