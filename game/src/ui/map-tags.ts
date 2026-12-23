// What floats over your squads on the map, and where the radio sits. Pure rules, so tests can read them.
import type { Activity, Footing } from '../sim/types'

/** Every tag carries the squad's name (Rifles 1). full: plus what it is doing, on every squad. picked: that only on
 *  the picked squad. letter: the name only. off: no tags. */
export type TagStyle = 'full' | 'picked' | 'letter' | 'off'

/** Does this squad's tag spell out what it is doing (DUG IN, PINNED!)? */
export const tagShowsWords = (style: TagStyle, picked: boolean) => style === 'full' || (style === 'picked' && picked)

/** How hot a squad is: hot = in the thick of it (pinned, attacking, convoy halted), busy = trading shots, calm = the rest. */
export type Heat = 'hot' | 'busy' | 'calm'
const HOT: Activity[] = ['pinned', 'attack', 'flank', 'pin', 'capture']
export const heatOf = (a: Activity): Heat => (HOT.includes(a) ? 'hot' : a === 'fighting' ? 'busy' : 'calm')

/** A name-only badge turns orange whenever its squad is in a fight, so you still spot trouble at a glance. */
export const badgeAlarm = (h: Heat) => h !== 'calm'

/** The small mark on a squad's tag and card for the ground it stands on: an arrow up on high ground, a drop of water
 *  when wading, nothing on ordinary ground. d is an SVG path in a 10 by 10 box, so map and card draw the same shape. */
export const FOOT_MARK: Record<NonNullable<Footing>, { d: string; col: string }> = {
  high: { d: 'M5 0.5 9.5 5.5H6.7V9.5H3.3V5.5H0.5Z', col: '#b5d56a' },
  water: { d: 'M5 0.3C6.6 2.7 8.4 4.5 8.4 6.4A3.4 3.4 0 0 1 1.6 6.4C1.6 4.5 3.4 2.7 5 0.3Z', col: '#7cc4ee' },
}

/** Phones keep the radio as a strip under the map; laptops put it in the side panel, under Call in. */
export const radioHome = (phone: boolean): 'map' | 'panel' => (phone ? 'map' : 'panel')

/** A box on screen, in CSS pixels. */
export type Box = { x: number; y: number; w: number; h: number }
const hits = (a: Box, b: Box, pad = 2) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y

/** A squad you can't see gets no full tag piled up at the edge of the map. It gets a small letter chip pressed
 *  against the edge, on the line from the middle of the view toward the squad, with a notch pointing at it.
 *  Chips on the same edge slide along that edge to make room, so they never stack inward over the map.
 *  Returns null for a squad that is on screen. `view` is the part of the map you can see. */
export type EdgeMark = { x: number; y: number; edge: 'left' | 'right' | 'top' | 'bottom'; ang: number }
export function edgeMarks(pts: { x: number; y: number }[], view: Box, size: number, gap = 3, wide = size): (EdgeMark | null)[] {
  // chips are `size` tall and up to `wide` across; keep room for the notch between chip and edge
  const mx = wide / 2 + 8, my = size / 2 + 8, L = view.x + mx, R = view.x + view.w - mx, T = view.y + my, B = view.y + view.h - my
  const cx = view.x + view.w / 2, cy = view.y + view.h / 2
  const out = pts.map((p): EdgeMark | null => {
    if (p.x >= view.x && p.x <= view.x + view.w && p.y >= view.y && p.y <= view.y + view.h) return null
    const dx = p.x - cx, dy = p.y - cy, ang = Math.atan2(dy, dx)
    // how far along the ray from the middle to hit each inset edge; the nearest one wins
    const tx = dx > 0 ? (R - cx) / dx : dx < 0 ? (L - cx) / dx : Infinity, ty = dy > 0 ? (B - cy) / dy : dy < 0 ? (T - cy) / dy : Infinity
    if (tx <= ty) return { x: dx > 0 ? R : L, y: Math.min(B, Math.max(T, cy + dy * tx)), edge: dx > 0 ? 'right' : 'left', ang }
    return { x: Math.min(R, Math.max(L, cx + dx * ty)), y: dy > 0 ? B : T, edge: dy > 0 ? 'bottom' : 'top', ang }
  })
  // spread each edge's chips out along it: a sweep forward, then pulled back inside if the last ran off the end
  for (const edge of ['left', 'right', 'top', 'bottom'] as const) {
    const vert = edge === 'left' || edge === 'right', k = vert ? 'y' : 'x', lo = vert ? T : L, hi = vert ? B : R, step = vert ? size : wide
    const row = out.filter((e): e is EdgeMark => !!e && e.edge === edge).sort((a, b) => a[k] - b[k])
    for (let i = 1; i < row.length; i++) row[i][k] = Math.max(row[i][k], row[i - 1][k] + step + gap)
    if (row.length && row[row.length - 1][k] > hi) { row[row.length - 1][k] = hi; for (let i = row.length - 2; i >= 0; i--) row[i][k] = Math.min(row[i][k], row[i + 1][k] - step - gap) }
    for (const e of row) e[k] = Math.max(lo, e[k])
  }
  return out
}

/** Edge chips that would sit under the zoom buttons (`keep`) slide along their edge, away from the corner, pushing
 *  the chips before them along too, so none is hidden and none can't be tapped. Changes the marks in place. */
export function clearOf(marks: (EdgeMark | null)[], keep: Box, view: Box, size: number, gap = 3, wide = size) {
  for (const edge of ['left', 'right', 'top', 'bottom'] as const) {
    const vert = edge === 'left' || edge === 'right', k = vert ? 'y' : 'x', step = (vert ? size : wide) + gap
    const [lo, hi, mid] = vert ? [keep.y, keep.y + keep.h, view.y + view.h / 2] : [keep.x, keep.x + keep.w, view.x + view.w / 2]
    const row = marks.filter((e): e is EdgeMark => !!e && e.edge === edge)
    if (!row.some(e => hits({ x: e.x - wide / 2, y: e.y - size / 2, w: wide, h: size }, keep))) continue
    // the buttons sit in a corner: slide toward the middle of the edge
    const back = (lo + hi) / 2 > mid; let at = back ? lo - step / 2 : hi + step / 2
    for (const e of row.sort((a, b) => (back ? b[k] - a[k] : a[k] - b[k]))) { e[k] = back ? Math.min(e[k], at) : Math.max(e[k], at); at = e[k] + (back ? -step : step) }
  }
}

/** Where a squad's tag goes: the first spot in `spots` (above its men first, then below them, then further out)
 *  that covers no soldier and no other tag. Failing that, the first spot clear of other tags (tags never stack
 *  on each other); failing that, the first spot. */
export function placeTag(spots: Box[], men: Box[], tags: Box[]): Box {
  const clear = (s: Box, bs: Box[]) => !bs.some(b => hits(s, b))
  return spots.find(s => clear(s, men) && clear(s, tags)) ?? spots.find(s => clear(s, tags)) ?? spots[0]
}
