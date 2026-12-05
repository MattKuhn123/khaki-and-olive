// The slim bar along the top of every lab: home (the start page), the game, then every lab,
// with the current one lit. Labs are PC-first; on a phone the bar scrolls sideways.
// It is a div with ln- class names so each lab's own nav and .tag styles leave it alone.
// Labs fill the window (html, body at 100%), so the bar sits in body's top padding and the lab keeps the rest.
import { GAME, LABS } from '../data/pages'

const CSS = `
body.has-labnav{box-sizing:border-box;padding-top:33px}
.labnav{position:absolute;top:0;left:0;right:0;z-index:50;box-sizing:border-box;flex-direction:row;gap:2px;display:flex;align-items:center;height:32px;padding:0 max(12px,env(safe-area-inset-right,0px)) 0 max(12px,env(safe-area-inset-left,0px));background:#14160f;border-bottom:1px solid #41463a;overflow-x:auto;white-space:nowrap;scrollbar-width:none;font:600 13px "Barlow Condensed","Arial Narrow",Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase}
.labnav::-webkit-scrollbar{display:none}
.labnav a{color:#a29c86;text-decoration:none;padding:4px 8px;border-radius:3px}
.labnav a:hover{color:#ebe4cf;background:#2d3125}
.labnav a[aria-current]{color:#1b1d16;background:#cdb47b}
.labnav .ln-home{color:#cdb47b;font-family:"Saira Stencil One","Barlow Condensed",sans-serif;letter-spacing:.04em;margin-right:6px}
.labnav .ln-sep{width:1px;height:16px;background:#41463a;margin:0 6px}
.labnav>*{flex:none}
.labnav .ln-tag{color:#6f6b5c;margin-left:2px}
`

/** Build the bar's HTML. `base` is the path from the lab page to the site root. */
export function labNavHtml(current: string, base = '../'): string {
  const link = (p: { id: string; path: string; name: string }) =>
    `<a href="${base}${p.path}"${p.id === current ? ' aria-current="page"' : ''}>${p.name}</a>`
  return `<a class="ln-home" href="${base}">Khaki &amp; Olive</a>${link(GAME)}<span class="ln-sep"></span><span class="ln-tag">Labs</span>${LABS.map(link).join('')}`
}

/** Put the bar at the top of this lab page. */
export function mountLabNav(current: string): void {
  if (window.top !== window) return // a lab shown inside another page needs no bar
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.appendChild(style)
  const nav = document.createElement('div')
  nav.className = 'labnav'
  nav.setAttribute('role', 'navigation')
  nav.setAttribute('aria-label', 'Labs')
  nav.innerHTML = labNavHtml(current)
  document.body.prepend(nav)
  document.body.classList.add('has-labnav')
}
