// The map is split into a grid of sectors, named like a field map: letters across
// the top (A, B, C...), numbers down the side (1, 2, 3...). A1 is the top-left.
// Every order the player gives is "Attack C3" or "Defend A2".
import type { Pt } from './geom'

export interface Sector { i: number; j: number }
export interface Grid { cols: number; rows: number; w: number; h: number }

/** The grid for a map: the mission's own, or about 250 px squares. */
export function gridFor(w: number, h: number, own?: { cols: number; rows: number }): Grid {
  const cols = own?.cols ?? Math.max(1, Math.round(w / 250)), rows = own?.rows ?? Math.max(1, Math.round(h / 240))
  return { cols, rows, w: w / cols, h: h / rows }
}
export const sectorName = (s: Sector) => String.fromCharCode(65 + s.i) + (s.j + 1)
export function sectorAt(g: Grid, p: Pt): Sector {
  return { i: Math.min(g.cols - 1, Math.max(0, Math.floor(p.x / g.w))), j: Math.min(g.rows - 1, Math.max(0, Math.floor(p.y / g.h))) }
}
export function sectorByName(g: Grid, name: string): Sector | null {
  const m = /^([A-Z])(\d+)$/.exec(name.toUpperCase()); if (!m) return null
  const s = { i: m[1].charCodeAt(0) - 65, j: +m[2] - 1 }
  return s.i < g.cols && s.j >= 0 && s.j < g.rows ? s : null
}
export const sameSector = (a?: Sector | null, b?: Sector | null) => !!a && !!b && a.i === b.i && a.j === b.j
export function sectorRect(g: Grid, s: Sector) { return { x: s.i * g.w, y: s.j * g.h, w: g.w, h: g.h } }
export function sectorCenter(g: Grid, s: Sector): Pt { return { x: (s.i + 0.5) * g.w, y: (s.j + 0.5) * g.h } }
/** Is p inside the sector? inset > 0 shrinks it (a spot right on the line counts as outside). */
export function inSector(g: Grid, s: Sector, p: Pt, inset = 0) {
  const x0 = s.i * g.w + inset, y0 = s.j * g.h + inset
  return p.x >= x0 && p.x <= x0 + g.w - 2 * inset && p.y >= y0 && p.y <= y0 + g.h - 2 * inset
}
/** The nearest point inside the sector, `inset` px in from its edges. */
export function clampToSector(g: Grid, s: Sector, p: Pt, inset = 10): Pt {
  const x0 = s.i * g.w + inset, y0 = s.j * g.h + inset
  return { x: Math.min(x0 + g.w - 2 * inset, Math.max(x0, p.x)), y: Math.min(y0 + g.h - 2 * inset, Math.max(y0, p.y)) }
}
