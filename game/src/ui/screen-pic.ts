// How to Play's Screen page: a small copy of the battle screen with a number on each part and a few words for it.
// It is copied from the live screen each time the page opens, so it always matches this device, this mission and
// this pack. A part the mission doesn't have (no support, say) gets no number.
import { utHtml } from '../data/ui-text'

/** The numbered parts, top to bottom: where each sits on the screen (the number goes on its left corner, or the right), and what to say about it. */
const PARTS: { at: string; right?: boolean; words: () => string }[] = [
  { at: '#chips [data-hud="reserves"]', right: true, words: () => utHtml('manual.screenReserves') },
  { at: '#squads .squad:not(.allcard):not(.slot)', words: () => utHtml('manual.screenSquads') },
  { at: '#squads .squad.slot.next', words: () => utHtml('manual.screenNext') },
  { at: '#cpBox', words: () => utHtml('manual.screenPoints') },
  { at: '#callin .cb.pw', words: () => utHtml('manual.screenPowers') },
]
/** Widest the copy is laid out on a laptop (px), so its side panel keeps its real size beside a cut-down map. */
const LAPTOP_W = 760

function copyScreen(app: HTMLElement): HTMLElement {
  const c = app.cloneNode(true) as HTMLElement
  // drawings don't come along with a copied canvas
  const from = app.querySelectorAll<HTMLCanvasElement>('aside canvas'), to = c.querySelectorAll<HTMLCanvasElement>('aside canvas')
  from.forEach((f, i) => { if (f.width && f.height) to[i].getContext('2d')!.drawImage(f, 0, 0) })
  c.querySelectorAll('.box-radio,.box-theater,.banner,.radio,.glitch').forEach(e => e.remove())
  return c
}
/** The middle of the battlefield as it looks now, at its real size. */
function copyMap(cv: HTMLCanvasElement, into: HTMLCanvasElement) {
  const w = into.clientWidth, h = into.clientHeight, k = cv.width / (cv.clientWidth || 1)
  if (!w || !h || !cv.width) return
  into.width = Math.round(w * k); into.height = Math.round(h * k)
  into.getContext('2d')!.drawImage(cv, (cv.width - into.width) / 2, (cv.height - into.height) / 2, into.width, into.height, 0, 0, into.width, into.height)
}
function draw(pic: HTMLElement, list: HTMLElement) {
  const app = document.querySelector<HTMLElement>('body > .app')!, w = pic.clientWidth
  const c = copyScreen(app)
  const width = matchMedia('(max-width:820px)').matches ? app.offsetWidth : Math.min(LAPTOP_W, app.offsetWidth), k = Math.min(1, w / width)
  c.style.width = width + 'px'; c.style.transform = `scale(${k})`; c.style.left = (w - width * k) / 2 + 'px'
  const spots = PARTS.map(p => c.querySelector<HTMLElement>(p.at)), map = c.querySelector<HTMLCanvasElement>('#cv')!
  // the parts are found; from here the copy must not answer to the real screen's ids, nor take taps or focus
  c.querySelectorAll<HTMLElement>('button').forEach(b => { (b as HTMLButtonElement).disabled = false; b.classList.remove('sel', 'on') })
  for (const id of ['pauseBtn', 'speedBtn']) { const b = c.querySelector<HTMLElement>('#' + id); if (b) b.style.width = document.getElementById(id)!.offsetWidth + 'px' }
  c.querySelectorAll('[id]').forEach(e => { if (e.id !== 'chips') e.removeAttribute('id') }); c.querySelector('#chips')?.removeAttribute('id')
  c.inert = true
  pic.replaceChildren(c); list.replaceChildren()
  pic.style.height = Math.ceil(c.offsetHeight * k) + 'px'
  copyMap(app.querySelector<HTMLCanvasElement>('#cv')!, map)
  const o = pic.getBoundingClientRect(); let n = 0
  // measured all at once: the page is centred, so it moves as the list under the picture fills
  spots.map(e => e?.getBoundingClientRect()).forEach((r, i) => {
    if (!r?.width) return
    const b = document.createElement('i'); b.className = 'scr-n'; b.textContent = String(++n)
    b.style.left = (PARTS[i].right ? r.right : r.left) - o.left + 'px'; b.style.top = r.top - o.top + 'px'; b.classList.toggle('right', !!PARTS[i].right); pic.append(b)
    const li = document.createElement('li'); li.innerHTML = `<i class="scr-n">${n}</i><span>${PARTS[i].words()}</span>`; list.append(li)
  })
}
/** Draws the page whenever it comes into view, or its width changes. paintMap brings the battlefield's picture up to date first (the game skips drawing it behind a laptop's menus). */
export function mountScreenPic(pic: HTMLElement, list: HTMLElement, paintMap: () => void) {
  let was = 0
  new ResizeObserver(() => { const w = pic.clientWidth; if (w === was) return; was = w; if (w) { paintMap(); draw(pic, list) } }).observe(pic)
}
