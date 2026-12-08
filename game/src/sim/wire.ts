// Barbed wire: a line the map maker draws. Men can't get through it anywhere; tanks and trucks roll
// straight over it and flatten a gap men can follow through. Engineers cut a gap where they're sent.
// A wire line is cut up into stretches STATS.wire.gap px long: a gap is always a whole stretch.
import { STATS } from '../data/stats'
import type { Pt } from './geom'
import type { ObstacleSpec } from '../missions/types'

export interface WireStretch { a: Pt; b: Pt; w: number }
type Line = { k: string; w: number; pts: Pt[] }

/** Every stretch of every wire line, in order. A stretch's index is its id (`ch` on its pieces). */
export function wireStretches(lines: Line[]): WireStretch[] {
  const out: WireStretch[] = []
  for (const L of lines) {
    if (L.k !== 'wire') continue
    for (let i = 1; i < L.pts.length; i++) {
      const a = L.pts[i - 1], b = L.pts[i], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(d / STATS.wire.gap))
      for (let k = 0; k < n; k++) out.push({ a: { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }, b: { x: a.x + ((b.x - a.x) * (k + 1)) / n, y: a.y + ((b.y - a.y) * (k + 1)) / n }, w: L.w })
    }
  }
  return out
}
/** The wire as blocking pieces (circles along each stretch, close enough that no man slips between). */
export function wirePieces(lines: Line[]): ObstacleSpec[] {
  const out: ObstacleSpec[] = []
  wireStretches(lines).forEach((s, ch) => {
    const R = Math.max(4, s.w / 2), d = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y), n = Math.max(1, Math.ceil(d / Math.max(4, R * 0.8)))
    for (let j = 0; j <= n; j++) out.push({ k: 'wire', x: Math.round(s.a.x + ((s.b.x - s.a.x) * j) / n), y: Math.round(s.a.y + ((s.b.y - s.a.y) * j) / n), r: Math.round(R), ch })
  })
  return out
}
