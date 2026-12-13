// The map is split into a grid of sectors, named like a field map: letters across
// the top (A, B, C...), numbers down the side (1, 2, 3...). A1 is the top-left.
// The player orders a spot (press, drag: see Spot); sectors name the places on the radio and in briefings,
// and map scripts can still order "Attack C3" or "Defend A2".
import type { Pt } from './geom'

/** A spot order's circle: the squad goes to (x, y), may roam up to r from it, and faces `face` (radians) once there. */
export interface Spot { x: number; y: number; r: number; face: number }
/** part: when a cliff or water cuts the sector, which side of it (see sector-parts.ts). Left out = all of it. */
export interface Sector { i: number; j: number; part?: number; spot?: Spot }
/** xs / ys: where each column and row starts and ends, so xs has cols + 1 entries (0 ... map width).
 *  Lines can be uneven, so a map's sectors can follow its ground (a whole village in one sector). */
export interface Grid { cols: number; rows: number; xs: number[]; ys: number[] }
/** A mission's grid: a count of even columns and rows, or the x and y of each line between sectors. */
export type GridSpec = { cols: number; rows: number } | { xs: number[]; ys: number[] }

const even = (n: number, size: number) => Array.from({ length: n + 1 }, (_, k) => (k * size) / n)
/** The grid for a map: the mission's own, or about 250 px squares. */
export function gridFor(w: number, h: number, own?: GridSpec): Grid {
  if (own && 'xs' in own) return { cols: own.xs.length + 1, rows: own.ys.length + 1, xs: [0, ...own.xs, w], ys: [0, ...own.ys, h] }
  const cols = own?.cols ?? Math.max(1, Math.round(w / 250)), rows = own?.rows ?? Math.max(1, Math.round(h / 240))
  return { cols, rows, xs: even(cols, w), ys: even(rows, h) }
}
const band = (edges: number[], v: number) => { let k = 0; while (k < edges.length - 2 && v >= edges[k + 1]) k++; return k }
export const sectorName = (s: Sector) => String.fromCharCode(65 + s.i) + (s.j + 1)
export function sectorAt(g: Grid, p: Pt): Sector {
  return { i: band(g.xs, p.x), j: band(g.ys, p.y) }
}
export function sectorByName(g: Grid, name: string): Sector | null {
  const m = /^([A-Z])(\d+)$/.exec(name.toUpperCase()); if (!m) return null
  const s = { i: m[1].charCodeAt(0) - 65, j: +m[2] - 1 }
  return s.i < g.cols && s.j >= 0 && s.j < g.rows ? s : null
}
export const sameSector = (a?: Sector | null, b?: Sector | null) => !!a && !!b && a.i === b.i && a.j === b.j
export function sectorRect(g: Grid, s: Sector) { return { x: g.xs[s.i], y: g.ys[s.j], w: g.xs[s.i + 1] - g.xs[s.i], h: g.ys[s.j + 1] - g.ys[s.j] } }
export function sectorCenter(g: Grid, s: Sector): Pt { const r = sectorRect(g, s); return { x: r.x + r.w / 2, y: r.y + r.h / 2 } }
/** Is p inside the sector? inset > 0 shrinks it (a spot right on the line counts as outside). */
export function inSector(g: Grid, s: Sector, p: Pt, inset = 0) {
  const r = sectorRect(g, s), x0 = r.x + inset, y0 = r.y + inset
  return p.x >= x0 && p.x <= x0 + r.w - 2 * inset && p.y >= y0 && p.y <= y0 + r.h - 2 * inset
}
/** The nearest point inside the sector, `inset` px in from its edges. */
export function clampToSector(g: Grid, s: Sector, p: Pt, inset = 10): Pt {
  const r = sectorRect(g, s), x0 = r.x + inset, y0 = r.y + inset
  return { x: Math.min(x0 + r.w - 2 * inset, Math.max(x0, p.x)), y: Math.min(y0 + r.h - 2 * inset, Math.max(y0, p.y)) }
}
