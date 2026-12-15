// Map size for maps made in the map lab. Sandbox and Frostbite stay 1500 x 950 (their ground is
// scripted); a lab map can be any size inside MAP_SIZE. Changing the size moves everything on the
// map with it, so each thing keeps its place against the edges (the start stays in the south,
// an entry on the north edge stays on it). Things keep their own size: a building stays as big.
import type { CustomMap } from './maps'
import type { Mark } from './briefings'
import type { Pt } from '../sim/geom'

/** Smallest and largest map in map px, and the step the lab rounds to. Sandbox is 1500 x 950.
 *  recW / recH: the recommended largest (Matt, 2026-12-07). Past it the lab warns: the ground is
 *  painted coarser and a laptop with no graphics chip may run slower. */
export const MAP_SIZE = { minW: 900, maxW: 4800, minH: 600, maxH: 3200, step: 50, recW: 2400, recH: 1600 }
/** Is this size past the recommended largest? */
export const overRecommended = (s: { w: number; h: number }) => s.w > MAP_SIZE.recW || s.h > MAP_SIZE.recH

/** A wanted size made legal: rounded to the step and kept inside the limits. */
export function legalSize(w: number, h: number): { w: number; h: number } {
  const S = MAP_SIZE, fit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round((Number.isFinite(v) ? v : lo) / S.step) * S.step))
  return { w: fit(w, S.minW, S.maxW), h: fit(h, S.minH, S.maxH) }
}

/** A mover from the old size to the new: scales a spot, keeping it on the map. */
function mover(from: { w: number; h: number }, to: { w: number; h: number }) {
  const kx = to.w / from.w, ky = to.h / from.h
  const x = (v: number) => Math.max(0, Math.min(to.w, Math.round(v * kx)))
  const y = (v: number) => Math.max(0, Math.min(to.h, Math.round(v * ky)))
  const pt = <P extends Pt>(p: P): P => ({ ...p, x: x(p.x), y: y(p.y) })
  /** a box keeps its width and height; its centre moves (and stays inside the map) */
  const box = <B extends { x: number; y: number; w: number; h: number }>(b: B): B => {
    const cx = Math.round((b.x + b.w / 2) * kx), cy = Math.round((b.y + b.h / 2) * ky)
    return { ...b, x: Math.max(0, Math.min(to.w - b.w, cx - Math.round(b.w / 2))), y: Math.max(0, Math.min(to.h - b.h, cy - Math.round(b.h / 2))) }
  }
  return { x, y, pt, box }
}

/** The map at a new size (made legal), everything on it moved to keep its place against the edges. */
export function resizeMap(m: CustomMap, w: number, h: number): CustomMap {
  const to = legalSize(w, h), M = mover(m.size, to)
  // sector lines stay in order and at least a sector's worth apart from the edges and each other
  const lines = (arr: number[], f: (v: number) => number) => arr.map(f).filter((v, i, a) => v > 0 && i === a.indexOf(v))
  return {
    ...m,
    size: to,
    sectors: { xs: lines(m.sectors.xs, M.x).filter(v => v < to.w), ys: lines(m.sectors.ys, M.y).filter(v => v < to.h) },
    obstacles: m.obstacles.map(o => ('w' in o ? M.box(o) : M.pt(o))) as CustomMap['obstacles'],
    points: m.points.map(p => M.pt(p)),
    anchors: Object.fromEntries(Object.entries(m.anchors).map(([k, p]) => [k, M.pt(p)])),
    tape: M.box(m.tape),
    garrisons: m.garrisons.map(g => ({ ...g, men: g.men.map(p => M.pt(p)) })),
    lines: m.lines.map(l => ({ ...l, pts: l.pts.map(p => M.pt(p)) })),
    areas: m.areas.map(a => ({ ...a, pts: a.pts.map(p => M.pt(p)) })),
    crossings: m.crossings.map(p => M.pt(p)),
    ...(m.props ? { props: m.props.map(p => M.pt(p)) } : {}),
    entries: m.entries.map(p => M.pt(p)),
    goal: { ...m.goal, targets: m.goal.targets.map(p => M.pt(p)) },
  }
}

/** Briefing marks moved the same way (arrows may start just off the map, so they are not kept inside). */
export function resizeMarks(marks: Mark[], from: { w: number; h: number }, to: { w: number; h: number }): Mark[] {
  const kx = to.w / from.w, ky = to.h / from.h, p = <P extends Pt>(q: P): P => ({ ...q, x: Math.round(q.x * kx), y: Math.round(q.y * ky) })
  return marks.map(m => (m.k === 'arrow' ? { ...m, pts: m.pts.map(p) } : p(m)))
}
