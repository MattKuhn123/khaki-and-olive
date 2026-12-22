// Links from a setting in one lab to the place in another lab that goes with it: a song to the maps
// that play it, a map's intel to its blueprint. The part after the # says what to open there.
import { MAPS, type CustomMap } from '../data/maps'

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** A link to a lab (its folder, like "maps"), opened on what `open` names: labHref('maps', 'c-gully', 'story'). */
export const labHref = (lab: string, ...open: string[]) => `../${lab}/${open.length ? '#' + open.map(encodeURIComponent).join('/') : ''}`
export const labLink = (text: string, lab: string, ...open: string[]) => `<a class="lab-link" href="${labHref(lab, ...open)}">${esc(text)}</a>`

/** What the address asks this lab to open: '#c-gully/story' is ['c-gully', 'story']. Read once and taken off the
 *  address, so a reload comes back to where you were working rather than to where the link led. */
export function labOpen(): string[] {
  const hash = location.hash; if (hash.length < 2) return []
  try { history.replaceState(null, '', location.pathname + location.search) } catch (_) { /* the address keeps it */ }
  try { return hash.slice(1).split('/').filter(Boolean).map(decodeURIComponent) } catch (_) { return [] }
}
/** Open something else when the address changes under a lab that is already on screen. */
export const onLabOpen = (f: (open: string[]) => void) => window.addEventListener('hashchange', () => { const o = labOpen(); if (o.length) f(o) })

/** Links to every mission in the game that fits, each opened on one tab of the map lab. */
export function mapLinks(fits: (c: CustomMap) => boolean, tab: string, most = 8): string {
  const all = MAPS.custom.filter(fits), more = all.length - most
  return all.slice(0, most).map(c => labLink(c.name.replace(/^Operation /, ''), 'maps', c.id, tab)).join(', ') + (more > 0 ? ` and ${more} more` : '')
}
