// The game's three zoom levels: Far, Middle and Close (plastic figures). Pure numbers, so the rulebook can check them.
import { HUD } from '../data/hud'

export const LEVEL_NAMES = ['Far', 'Middle', 'Close'] as const
/** A Sandbox-sized map: levels show soldiers at the same size on any map as they would on this one. */
export const REF_W = 1500, REF_H = 950
/** Screens narrower than this count as a phone held upright. */
export const PHONE_W = 600

/** The three levels as zoom values (1 = the whole map fits the screen), for a cw x ch map view showing a W x H map.
 *  Never further out than the whole map. */
export function zoomLevels(cw: number, ch: number, W: number, H: number, z = HUD.zoom): number[] {
  if (cw <= 0 || ch <= 0) return [1, 1, 1]
  const fit = Math.min(cw / W, ch / H) // screen px per map px with the whole map showing
  const phone = cw < PHONE_W
  const base = phone ? Math.max(cw / REF_W, ch / REF_H) : Math.min(cw / REF_W, ch / REF_H) // px per map px at level "1"
  const k = phone ? [z.phoneFar, z.phoneMiddle, z.phoneClose] : [z.laptopFar, z.laptopMiddle, z.laptopClose]
  const out: number[] = []
  for (const f of k) out.push(Math.max(1, (base * f) / fit, out.length ? out[out.length - 1] : 1))
  return out
}
/** The level a new game opens on: Middle on a phone, Far on a laptop. */
export function startLevel(cw: number) { return cw < PHONE_W ? 1 : 0 }
/** One step in (+1) or out (-1), staying inside Far..Close. */
export function stepLevel(level: number, dir: number) { return Math.max(0, Math.min(LEVEL_NAMES.length - 1, level + Math.sign(dir))) }
/** Plastic figures show only at the Close level; Far and Middle show map icons. */
export function figuresAt(level: number) { return level === LEVEL_NAMES.length - 1 }
/** Smooth start and stop for a step's glide, t from 0 to 1. */
export function ease(t: number) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
