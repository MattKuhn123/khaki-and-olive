// Small line icons for the HUD buttons, drawn on a 24×24 grid. One path each, stroked in the
// button's text colour, so they follow the button's state (lit, waiting, out).
// Power icons live with the rest of each power's look in data/powers.ts.
import { POWERS } from '../data/powers'
export const ICON_PATHS: Record<string, string> = {
  // call-ins
  rifles: 'M2 15l4-3h16M6 12h8M2 15v2h4l3-3M12 12v3',
  mg: 'M2 11h15v3H2zM17 12.5h5M6 14l-2 6M10 14l2 6',
  bazooka: 'M2 10h17v4H2zM19 12h3M7 14v5M2 9v6',
  tank: 'M5 19h14a2.5 2.5 0 000-5H5a2.5 2.5 0 000 5zM7 14v-3h9v3M16 12h6',
  flame: 'M12 3c3 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-7 1 2 2 3 3 3 0-3-1-5 0-7z',
  // squad orders
  aggressive: 'M5 6l6 6-6 6M12 6l6 6-6 6',
  defensive: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  hold: 'M6 21V4h11l-2 4 2 4H6',
  fallback: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
}
/** An inline SVG for one of the icons above (an empty square if the id is unknown). */
export function icon(id: string, size = 22): string {
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${(POWERS as Record<string, { icon: string }>)[id]?.icon ?? ICON_PATHS[id] ?? 'M5 5h14v14H5z'}"/></svg>`
}
