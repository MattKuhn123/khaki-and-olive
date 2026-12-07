// A call-in button's picture: the unit's own map icon (shape + mark, set in the unit lab),
// drawn by the same code that draws it on the map, minus the facing notch.
import { BASE_PAL, glyph, iconOf, setCtx } from '../render/figures'

/** A small canvas showing unit `kind`'s map icon, `size` CSS pixels square. */
export function unitIconCanvas(kind: string, size: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'), dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1))
  cv.className = 'uico'; cv.width = cv.height = Math.round(size * dpr); cv.style.width = cv.style.height = size + 'px'
  cv.setAttribute('aria-hidden', 'true')
  const ctx = cv.getContext('2d'); if (!ctx) return cv
  const { shape, mark } = iconOf(kind)
  // how far the icon reaches from its centre, in icon radii: the tank's gun line reaches furthest
  const gun = shape === 'pill' || mark === 'gun', up = gun ? 1.9 : shape === 'star' ? 1.2 : 1.1, side = shape === 'pill' ? 1.4 : shape === 'star' ? 1.2 : 1.05
  // a plain circle (every default icon) fills the button: its radius is 0.85 icon radii
  const r = shape === 'circle' && !gun ? (size * 0.94) / 1.7 : (size * 0.94) / Math.max(up + 1.0, side * 2), cy = size / 2 + (gun ? (up - 1.0) * r / 2 : 0)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.translate(size / 2, cy)
  setCtx(ctx)
  glyph(kind, -Math.PI / 2, -Math.PI / 2, BASE_PAL.khaki, 'khaki', r, Math.max(0.8, size / 22), false)
  return cv
}
