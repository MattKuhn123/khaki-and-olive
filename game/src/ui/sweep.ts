// Area select: with nobody picked, hold on the map and a circle grows under the finger (or cursor).
// Slide while holding to paint it across the map; every squad it touches is picked when you let go.
// Sizes are screen pixels, so the circle feels the same at every zoom. Knobs: HUD.sweep (src/data/hud.ts).
import { HUD } from '../data/hud'

type Pt = { x: number; y: number }
type SquadLike = { members: { x: number; y: number; alive: boolean }[] }

/** How big the circle is (screen px) after holding this many seconds since it appeared. */
export function sweepRadius(heldFor: number, cfg = HUD.sweep): number {
  if (cfg.growSec <= 0) return cfg.maxPx
  const k = Math.min(1, Math.max(0, heldFor / cfg.growSec))
  return cfg.startPx + (cfg.maxPx - cfg.startPx) * k
}

/** The squads the painted trail touches: any living man inside any of the circles along it.
 *  pts are map points; r is the radius in map units. Keeps the order the squads came in. */
export function sweptSquads<S extends SquadLike>(squads: S[], pts: Pt[], r: number): S[] {
  const r2 = r * r
  return squads.filter(q => q.members.some(m => m.alive && pts.some(p => (m.x - p.x) ** 2 + (m.y - p.y) ** 2 <= r2)))
}
