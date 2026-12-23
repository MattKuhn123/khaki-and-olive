// The game's two zoom levels: Out (map icons) and In (plastic figures). Pure numbers, so the rulebook can check them.
import { HUD } from '../data/hud'

export const LEVEL_NAMES = ['Out', 'In'] as const
/** A Sandbox-sized map: levels show soldiers at the same size on any map as they would on this one. */
export const REF_W = 1500, REF_H = 950
/** Screens narrower than this count as a phone held upright. */
export const PHONE_W = 600

/** The two levels as zoom values (1 = the whole map fits the screen), for a cw x ch map view showing a W x H map.
 *  Never further out than the whole map. On a phone, never so far out that a short map leaves empty bands above and below it. */
export function zoomLevels(cw: number, ch: number, W: number, H: number, z = HUD.zoom): number[] {
  if (cw <= 0 || ch <= 0) return [1, 1]
  const fit = Math.min(cw / W, ch / H) // screen px per map px with the whole map showing
  const phone = cw < PHONE_W
  const base = phone ? Math.max(cw / REF_W, ch / REF_H) : Math.min(cw / REF_W, ch / REF_H) // px per map px at "1"
  const k = phone ? [z.phoneOut, z.phoneIn] : [z.laptopOut, z.laptopIn]
  const least = phone ? Math.max(1, ch / H / fit) : 1
  const out: number[] = []
  for (const f of k) out.push(Math.max(least, (base * f) / fit, out.length ? out[out.length - 1] : least))
  return out
}
/** A new game opens zoomed out, on phone and laptop alike. */
export function startLevel(_cw: number) { return 0 }
/** One step in (+1) or out (-1), staying inside Out..In. */
export function stepLevel(level: number, dir: number) { return Math.max(0, Math.min(LEVEL_NAMES.length - 1, level + Math.sign(dir))) }
/** Where the zoom button goes: from Out to In, and from In back to Out. */
export function otherLevel(level: number) { return stepLevel(level, 1) !== level ? stepLevel(level, 1) : 0 }
/** Plastic figures show only zoomed in; zoomed out shows map icons. */
export function figuresAt(level: number) { return level === LEVEL_NAMES.length - 1 }
/** Smooth start and stop for a step's glide, t from 0 to 1. */
export function ease(t: number) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }

// ---------------- two fingers on a phone: pan or pinch? ----------------
/** px the fingers must travel together before a two-finger gesture is settled as a pan. */
const PAN_SURE = 24
/** px the gap between the fingers must change by at least, so two fingers held close together don't zoom at a twitch. */
const PINCH_LEAST = 40
export interface Fingers { gap: number; cx: number; cy: number }
export const fingersOf = (a: { x: number; y: number }, b: { x: number; y: number }): Fingers => ({ gap: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 })
/** What two fingers are doing, from where they landed to where they are now: spreading ('in'), pinching ('out'),
 *  moving together ('pan'), or too early to say (null; the map pans meanwhile). It's a pinch only if the gap grew by the
 *  share `pinch` (or shrank by as much) and by more than the fingers travelled together. */
export function twoFingers(from: Fingers, now: Fingers, pinch = HUD.zoom.pinch): 'in' | 'out' | 'pan' | null {
  const change = Math.abs(now.gap - from.gap), travel = Math.hypot(now.cx - from.cx, now.cy - from.cy)
  if (change > travel && change >= PINCH_LEAST) {
    if (now.gap >= from.gap * (1 + pinch)) return 'in'
    if (now.gap <= from.gap / (1 + pinch)) return 'out'
  }
  return travel >= PAN_SURE && travel >= change ? 'pan' : null
}
