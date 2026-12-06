// Editing the grease-pencil marks on a briefing map (the Map lab's Briefing tab): finding the
// mark under the mouse, moving it, resizing it. Marks are in map pixels; see src/data/briefings.ts.
import type { Mark } from '../data/briefings'
import type { Pt } from '../sim/geom'

const r0 = Math.round

/** Points along the arrow's pencil line, the same curve the briefing draws (see dossier.ts pathOf). */
export function arrowPath(p: Pt[], n = 24): Pt[] {
  if (p.length < 3) return [p[0], p[p.length - 1]]
  const out: Pt[] = []
  if (p.length === 3) {
    const c = { x: 2 * p[1].x - (p[0].x + p[2].x) / 2, y: 2 * p[1].y - (p[0].y + p[2].y) / 2 }
    for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) ** 2, b = 2 * t * (1 - t), d = t * t; out.push({ x: a * p[0].x + b * c.x + d * p[2].x, y: a * p[0].y + b * c.y + d * p[2].y }) }
    return out
  }
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3
    out.push({ x: a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x, y: a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y })
  }
  return out
}

function segDist(a: Pt, b: Pt, p: Pt) {
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy
  const t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)) : 0
  return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y)
}

/** A note's box in map px, before its small tilt. `width` measures the text at a font size. */
export function noteBox(m: Extract<Mark, { k: 'note' }>, width: (text: string, size: number) => number) {
  const s = m.size ?? 54, w = width(m.text, s)
  return { x: m.align === 'end' ? m.x - w : m.x, y: m.y - s * 0.85, w, h: s * 1.1 }
}

/** The small square that resizes a ring or a box (none for arrows and notes). */
export function sizeHandleOf(m: Mark): Pt | null {
  if (m.k === 'ring') return { x: m.x + m.rx * Math.SQRT1_2, y: m.y + m.ry * Math.SQRT1_2 }
  if (m.k === 'box') return { x: m.x + m.w, y: m.y + m.h }
  return null
}

export interface MarkHit { i: number; dot?: number; size?: boolean }
/** What is under `p`: the picked mark's dots and size square first, then the topmost mark. */
export function hitMark(marks: Mark[], p: Pt, tol: number, picked: number | null, width: (text: string, size: number) => number): MarkHit | null {
  const near = (q: Pt, r = tol) => Math.hypot(q.x - p.x, q.y - p.y) <= r
  if (picked !== null && marks[picked]) {
    const m = marks[picked], h = sizeHandleOf(m)
    if (h && near(h, tol * 1.4)) return { i: picked, size: true }
    if (m.k === 'arrow') for (let k = m.pts.length - 1; k >= 0; k--) if (near(m.pts[k], tol * 1.4)) return { i: picked, dot: k }
  }
  for (let i = marks.length - 1; i >= 0; i--) {
    const m = marks[i]
    if (m.k === 'note') { const b = noteBox(m, width); if (p.x >= b.x - tol && p.x <= b.x + b.w + tol && p.y >= b.y - tol && p.y <= b.y + b.h + tol) return { i } }
    else if (m.k === 'arrow') { const L = arrowPath(m.pts); for (let k = 1; k < L.length; k++) if (segDist(L[k - 1], L[k], p) <= Math.max(tol, 12)) return { i } }
    else if (m.k === 'ring') {
      // on the pencil line, or anywhere inside a small ring
      const d = Math.hypot((p.x - m.x) / Math.max(1, m.rx), (p.y - m.y) / Math.max(1, m.ry)), edge = tol / Math.min(m.rx, m.ry)
      if (Math.abs(d - 1) <= Math.max(edge, 0.12) || (d < 1 && Math.min(m.rx, m.ry) < 60)) return { i }
    } else {
      const inX = p.x >= m.x - tol && p.x <= m.x + m.w + tol, inY = p.y >= m.y - tol && p.y <= m.y + m.h + tol
      const onEdge = Math.min(Math.abs(p.x - m.x), Math.abs(p.x - m.x - m.w)) <= tol || Math.min(Math.abs(p.y - m.y), Math.abs(p.y - m.y - m.h)) <= tol
      if (inX && inY && (onEdge || Math.min(m.w, m.h) < 80)) return { i }
    }
  }
  return null
}

/** `orig` moved by dx, dy (a copy, whole pixels). */
export function movedMark(orig: Mark, dx: number, dy: number): Mark {
  if (orig.k === 'arrow') return { ...orig, pts: orig.pts.map(q => ({ x: r0(q.x + dx), y: r0(q.y + dy) })) }
  return { ...orig, x: r0(orig.x + dx), y: r0(orig.y + dy) }
}
/** A ring or box stretched so its size square sits at `p`. */
export function resizedMark(m: Mark, p: Pt): Mark {
  if (m.k === 'ring') return { ...m, rx: Math.max(16, r0(Math.abs(p.x - m.x) / Math.SQRT1_2)), ry: Math.max(16, r0(Math.abs(p.y - m.y) / Math.SQRT1_2)) }
  if (m.k === 'box') return { ...m, w: Math.max(20, r0(p.x - m.x)), h: Math.max(20, r0(p.y - m.y)) }
  return m
}

/** A short name for the marks list: "Olive arrow", "Note: ARTY?". */
export function markName(m: Mark) {
  const side = m.side === 'olive' ? 'Olive' : 'Khaki'
  if (m.k === 'note') return `${side} note: ${m.text}`
  return `${side} ${m.k === 'arrow' ? 'arrow' : m.k === 'ring' ? (m.dash === 'dash' ? 'ring (guess)' : m.dash === 'dot' ? 'ring (patrol)' : 'ring') : 'box'}`
}
