// Barbed wire and tank traps: lines the map maker draws in the map lab, mirror images of each other.
// Barbed wire: men can't get through it anywhere. Tanks and trucks roll straight over it and flatten a gap
// men can follow through. Engineers cut a gap where they're sent.
// Tank traps (steel hedgehogs): tanks and trucks can't get through them anywhere; men walk straight
// through. Engineers blow a gap where they're sent.
// Each line is cut up into stretches (STATS.wire.gap / STATS.traps.gap px long): a gap is always a whole stretch.
import { STATS } from '../data/stats'
import type { Pt } from './geom'
import type { ObstacleSpec } from '../missions/types'

export interface WireStretch { a: Pt; b: Pt; w: number }
type Line = { k: string; w: number; pts: Pt[] }
type Kind = 'wire' | 'traps'
const GAP = (k: Kind) => (k === 'wire' ? STATS.wire.gap : STATS.traps.gap)

function stretches(lines: Line[], k: Kind): WireStretch[] {
  const out: WireStretch[] = [], gap = GAP(k)
  for (const L of lines) {
    if (L.k !== k) continue
    for (let i = 1; i < L.pts.length; i++) {
      const a = L.pts[i - 1], b = L.pts[i], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(d / gap))
      for (let j = 0; j < n; j++) out.push({ a: { x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n }, b: { x: a.x + ((b.x - a.x) * (j + 1)) / n, y: a.y + ((b.y - a.y) * (j + 1)) / n }, w: L.w })
    }
  }
  return out
}
function pieces(lines: Line[], k: Kind): ObstacleSpec[] {
  const out: ObstacleSpec[] = []
  stretches(lines, k).forEach((s, ch) => {
    const R = Math.max(4, s.w / 2), d = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y), n = Math.max(1, Math.ceil(d / Math.max(4, R * 0.8)))
    for (let j = 0; j <= n; j++) out.push({ k, x: Math.round(s.a.x + ((s.b.x - s.a.x) * j) / n), y: Math.round(s.a.y + ((s.b.y - s.a.y) * j) / n), r: Math.round(R), ch })
  })
  return out
}
/** Every stretch of every wire line, in order. A stretch's index is its id (`ch` on its pieces). */
export const wireStretches = (lines: Line[]) => stretches(lines, 'wire')
/** The wire as blocking pieces (circles along each stretch, close enough that no man slips between). */
export const wirePieces = (lines: Line[]) => pieces(lines, 'wire')
/** Every stretch of every tank trap line, in order (ids like the wire's, counted separately). */
export const trapStretches = (lines: Line[]) => stretches(lines, 'traps')
/** The tank traps as blocking pieces (close enough that no tank or truck slips between). */
export const trapPieces = (lines: Line[]) => pieces(lines, 'traps')
