// A cliff, a river or a ravine can cut a sector in two. Each piece you can walk around in
// without crossing it is a "part" of the sector. When you order a squad into a split sector,
// it goes to the part on the side you pressed, not to whichever side the middle falls on.
import type { Pt } from './geom'
import { sectorRect, type Grid, type Sector } from './sectors'
import { CELL, type World } from './world'

/** Bits smaller than this share of the sector's open ground don't count as a part of their own
 *  (a gap between two boulders), and neither do bits smaller than MIN_CELLS cells. */
export const PART_SHARE = 0.12
export const MIN_CELLS = 12

export interface Parts {
  /** For each cell in the sector's box: which part it is in, or -1 (blocked, or a scrap too small to count). */
  lab: Int16Array
  c0: number; r0: number; cw: number; ch: number
  /** How many parts. 1 = the sector isn't split. */
  n: number
  /** An open spot near the middle of each part. */
  center: Pt[]
  /** Like lab, but every cell (rocks and the cliff face too) goes with its nearest part: for shading, with no holes. */
  fill: Int16Array
}

export function sectorParts(w: World, g: Grid, s: Sector): Parts {
  const r = sectorRect(g, s)
  const c0 = Math.max(0, Math.floor(r.x / CELL)), r0 = Math.max(0, Math.floor(r.y / CELL))
  const c1 = Math.min(w.GW - 1, Math.ceil((r.x + r.w) / CELL) - 1), r1 = Math.min(w.GH - 1, Math.ceil((r.y + r.h) / CELL) - 1)
  const cw = c1 - c0 + 1, ch = r1 - r0 + 1, raw = new Int16Array(cw * ch).fill(-1)
  const open = (k: number) => !w.blocked[(r0 + Math.floor(k / cw)) * w.GW + c0 + (k % cw)]
  let total = 0
  for (let k = 0; k < raw.length; k++) if (open(k)) total++
  // flood-fill each open piece (4 neighbours: a diagonal squeeze past a cliff end doesn't join)
  const sizes: number[] = [], stack: number[] = []
  for (let k = 0; k < raw.length; k++) {
    if (raw[k] !== -1 || !open(k)) continue
    const id = sizes.length; let n = 0
    raw[k] = id; stack.push(k)
    while (stack.length) {
      const q = stack.pop()!; n++
      const x = q % cw, y = (q - x) / cw
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue
        const nk = ny * cw + nx
        if (raw[nk] === -1 && open(nk)) { raw[nk] = id; stack.push(nk) }
      }
    }
    sizes.push(n)
  }
  const big = Math.max(MIN_CELLS, total * PART_SHARE), renum = sizes.map(() => -1)
  let n = 0
  sizes.forEach((sz, id) => { if (sz >= big) renum[id] = n++ })
  const lab = new Int16Array(raw.length).fill(-1)
  for (let k = 0; k < raw.length; k++) if (raw[k] >= 0) lab[k] = renum[raw[k]]
  const P: Parts = { lab, c0, r0, cw, ch, n: Math.max(1, n), center: [], fill: lab }
  if (n === 0) { P.center.push({ x: r.x + r.w / 2, y: r.y + r.h / 2 }); return P }
  if (n > 1) P.fill = lab.map((v, k) => v >= 0 ? v : partAt(P, cellPt(P, k % cw, Math.floor(k / cw))))
  for (let i = 0; i < n; i++) {
    let sx = 0, sy = 0, m = 0
    for (let k = 0; k < lab.length; k++) if (lab[k] === i) { sx += k % cw; sy += Math.floor(k / cw); m++ }
    P.center.push(nearestIn(P, i, cellPt(P, sx / m, sy / m)))
  }
  return P
}

const cellPt = (P: Parts, x: number, y: number): Pt => ({ x: (P.c0 + x) * CELL + CELL / 2, y: (P.r0 + y) * CELL + CELL / 2 })

/** The part a spot is in. A spot on the cliff itself, or in a scrap, counts as the nearest part. */
export function partAt(P: Parts, p: Pt): number {
  if (P.n === 1) return 0
  const x = Math.floor(p.x / CELL) - P.c0, y = Math.floor(p.y / CELL) - P.r0
  if (x >= 0 && y >= 0 && x < P.cw && y < P.ch && P.lab[y * P.cw + x] >= 0) return P.lab[y * P.cw + x]
  let best = 0, bd = Infinity
  for (let k = 0; k < P.lab.length; k++) {
    if (P.lab[k] < 0) continue
    const d = (k % P.cw - x) ** 2 + (Math.floor(k / P.cw) - y) ** 2
    if (d < bd) { bd = d; best = P.lab[k] }
  }
  return best
}

/** The open spot in part i nearest p. */
export function nearestIn(P: Parts, i: number, p: Pt): Pt {
  const x = (p.x - CELL / 2) / CELL - P.c0, y = (p.y - CELL / 2) / CELL - P.r0
  let bk = -1, bd = Infinity
  for (let k = 0; k < P.lab.length; k++) {
    if (P.lab[k] !== i) continue
    const d = (k % P.cw - x) ** 2 + (Math.floor(k / P.cw) - y) ** 2
    if (d < bd) { bd = d; bk = k }
  }
  return bk < 0 ? p : cellPt(P, bk % P.cw, Math.floor(bk / P.cw))
}

/** Part i as rows of rectangles (runs of cells), clipped to the sector, for shading it on the map. */
export function partRects(P: Parts, i: number, g: Grid, s: Sector) {
  const r = sectorRect(g, s), out: { x: number; y: number; w: number; h: number }[] = []
  for (let y = 0; y < P.ch; y++) {
    let x = 0
    while (x < P.cw) {
      if (P.fill[y * P.cw + x] !== i) { x++; continue }
      const a = x; while (x < P.cw && P.fill[y * P.cw + x] === i) x++
      const x0 = Math.max(r.x, (P.c0 + a) * CELL), x1 = Math.min(r.x + r.w, (P.c0 + x) * CELL)
      const y0 = Math.max(r.y, (P.r0 + y) * CELL), y1 = Math.min(r.y + r.h, (P.r0 + y + 1) * CELL)
      if (x1 > x0 && y1 > y0) out.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 })
    }
  }
  return out
}
