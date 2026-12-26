// Area select: with nobody picked, hold on the map and a circle grows under the finger (or cursor).
// Slide while holding to paint it across the map; every squad it touches is picked when you let go.
// Sizes are screen pixels, so the circle feels the same at every zoom. Knobs: HUD.sweep (src/data/hud.ts).
import { HUD } from '../data/hud'

type Pt = { x: number; y: number }
type SquadLike = { members: { x: number; y: number; alive: boolean }[] }

/** How big the circle is (screen px) after holding this many seconds since it appeared. */
export function sweepRadius(heldFor: number, cfg: { startPx: number; maxPx: number; growSec: number } = HUD.sweep): number {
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

/** Who is still picked once the dead drop out: the survivors of a group (one left is a plain pick), or nobody. */
export function stillPicked<S extends { members: { alive: boolean }[] }>(picked: S, group: S[] | null): { picked: S | null; group: S[] | null } {
  const all = group ?? [picked], live = all.filter(q => q.members.some(m => m.alive))
  if (live.length === all.length) return { picked, group }
  return { picked: live[0] ?? null, group: live.length > 1 ? live : null }
}

// Double-tap a squad (its card or its men) to pick every squad of the same type: all the rifle squads, all the MG teams...
type Typed = { role: string; special?: string }
/** A squad's type: riflemen, paratroopers, or which special (MG, bazooka, tank, flame, engineer...). */
export const squadType = (q: Typed) => q.role === 'special' ? `special:${q.special}` : q.role
/** Every squad of the same type as this one, in the order they came. */
export const sameType = <S extends Typed>(squads: S[], q: S): S[] => squads.filter(o => squadType(o) === squadType(q))
/** Is this tap the second of a double-tap on the same squad? (second tap within HUD.pick.doubleTapMs) */
export const isDoubleTap = (prev: { key: unknown; t: number } | null, key: unknown, t: number, ms = HUD.pick.doubleTapMs) =>
  !!prev && prev.key === key && t - prev.t <= ms
/** The same on the map, by place: a quick second tap close to the one that picked a squad, whatever is under it now. */
export const isSecondTap = (prev: { t: number; at?: Pt } | null, at: Pt, t: number, ms = HUD.pick.doubleTapMs) =>
  !!prev?.at && t - prev.t <= ms && Math.hypot(at.x - prev.at.x, at.y - prev.at.y) <= 24
