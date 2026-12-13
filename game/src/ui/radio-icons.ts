// The little stamp in front of each radio line, one per kind, so you can tell what a line is about
// without reading it. Drawn as tiny inline pictures in the line's own ink colour (see dossier.css .rk).
import type { Kind } from './radio-feed'

const svg = (body: string) => `<svg viewBox="0 0 16 16" aria-hidden="true">${body}</svg>`
const S = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"'
export const RADIO_ICON: Record<Exclude<Kind, null>, string> = {
  order: svg(`<path ${S} d="M3 8.5l3.5 3.5L13 4"/>`),                                            // a tick: order taken
  contact: svg(`<circle ${S} stroke-width="2" cx="8" cy="8" r="4.6"/><path ${S} stroke-width="2" d="M8 0.5v4M8 11.5v4M0.5 8h4M11.5 8h4"/>`), // crosshair
  loss: svg(`<path ${S} stroke-width="2.8" d="M3.5 3.5l9 9M12.5 3.5l-9 9"/>`),                   // a cross: someone lost
  arrive: svg(`<path ${S} d="M3 8l5-4 5 4M3 13l5-4 5 4"/>`),                                    // chevrons: help coming up
  good: svg(`<path fill="currentColor" d="M8 1l2.1 4.6 5 .5-3.8 3.3 1.1 4.9L8 11.8 3.6 14.3l1.1-4.9L.9 6.1l5-.5z"/>`), // a star
  alert: svg(`<path fill="currentColor" d="M8 1L15.5 14.5H.5z"/><path stroke="var(--rk-cut,#b0362a)" stroke-width="2" d="M8 5.5v4.5M8 11.5v1.5"/>`), // warning triangle
}
/** The stamp for a line's kind, or nothing for plain talk. */
export const radioIcon = (k: Kind) => (k ? `<i class="rk k-${k}">${RADIO_ICON[k]}</i>` : '')
