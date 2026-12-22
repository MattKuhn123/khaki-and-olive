// The slim bar along the top of every lab: home (the start page), the game, then every lab,
// with the current one lit, the pack picker, and a Guide link to the lab's section of the README. Labs are PC-first; on a phone the bar scrolls sideways.
// It is a div with ln- class names so each lab's own nav and .tag styles leave it alone.
// Labs fill the window (html, body at 100%), so the bar sits in body's top padding and the lab keeps the rest.
import { GAME, LABS } from '../data/pages'
import { PACK, PACK_NAME, PACKS } from './pack'
import { issueFor, readme } from './lab-send'

const CSS = `
body.has-labnav{box-sizing:border-box;padding-top:33px}
.labnav{position:absolute;top:0;left:0;right:0;z-index:50;box-sizing:border-box;flex-direction:row;gap:2px;display:flex;align-items:center;height:32px;padding:0 max(12px,env(safe-area-inset-right,0px)) 0 max(12px,env(safe-area-inset-left,0px));background:#14160f;border-bottom:1px solid #41463a;overflow-x:auto;white-space:nowrap;scrollbar-width:none;font:600 13px "Barlow Condensed","Arial Narrow",Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase}
.labnav::-webkit-scrollbar{display:none}
.lab-link{color:#cdb47b;text-decoration:underline;text-decoration-color:#7d7150;text-underline-offset:2px}
.lab-link:hover{color:#ebe4cf}
.labnav a{color:#a29c86;text-decoration:none;padding:4px 8px;border-radius:3px}
.labnav a:hover{color:#ebe4cf;background:#2d3125}
.labnav a[aria-current]{color:#1b1d16;background:#cdb47b}
.labnav .ln-home{color:#cdb47b;font-family:"Saira Stencil One","Barlow Condensed",sans-serif;letter-spacing:.04em;margin-right:6px}
.labnav .ln-sep{width:1px;height:16px;background:#41463a;margin:0 6px}
.labnav>*{flex:none}
.labnav .ln-guide{color:#cdb47b;margin-left:6px}
.labnav .ln-tag{color:#6f6b5c;margin-left:2px}
.labnav .ln-pack{margin-left:auto;display:flex;align-items:center;gap:6px;padding-left:12px;color:#6f6b5c}
.labnav .ln-pack select{font:inherit;letter-spacing:inherit;text-transform:none;color:#cdb47b;background:#2d3125;border:1px solid #41463a;border-radius:3px;padding:2px 4px}
.ln-dlg{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(10,11,8,.7);font:15px "Barlow Condensed","Arial Narrow",Arial,sans-serif;color:#ebe4cf}
.ln-dlg form{background:#1f2219;border:1px solid #41463a;border-radius:4px;padding:18px 20px;width:min(420px,90vw);display:grid;gap:10px}
.ln-dlg h2{margin:0;font:400 22px "Saira Stencil One","Barlow Condensed",sans-serif;color:#cdb47b}
.ln-dlg p{margin:0;color:#a29c86;line-height:1.3}
.ln-dlg label{display:grid;gap:3px}
.ln-dlg input,.ln-dlg select{font:inherit;color:#ebe4cf;background:#2d3125;border:1px solid #41463a;border-radius:3px;padding:5px 7px}
.ln-dlg .ln-row{display:flex;gap:8px;justify-content:flex-end}
.ln-dlg button{font:600 14px "Barlow Condensed",sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:6px 12px;border-radius:3px;border:1px solid #41463a;background:#2d3125;color:#ebe4cf;cursor:pointer}
.ln-dlg button.ln-go{background:#cdb47b;color:#1b1d16;border-color:#cdb47b}
.ln-dlg .ln-err{color:#e0784a;min-height:1.2em}
`

/** The army men game's name in the pack picker. */
const ARMY = 'Army men'

/** The README section about a lab (its heading is "<Name> lab"); the README top for anything else. */
export function guideHref(current: string): string {
  const lab = LABS.find(p => p.id === current)
  return readme(lab ? lab.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-lab' : '')
}

/** Build the bar's HTML. `base` is the path from the lab page to its pack's root (the site root
 *  for the army men game, /<pack>/ in a pack), so every link stays inside the pack. */
export function labNavHtml(current: string, base = '../', pack = PACK, packs = PACKS): string {
  const link = (p: { id: string; path: string; name: string }) =>
    `<a href="${base}${p.path}"${p.id === current ? ' aria-current="page"' : ''}>${p.name}</a>`
  const home = pack ? base + '../' : base
  const opts = ['', ...packs].map(p => `<option value="${p}"${p === pack ? ' selected' : ''}>${p ? p : ARMY}</option>`).join('')
  return `<a class="ln-home" href="${home}">Khaki &amp; Olive</a>${link(GAME)}<span class="ln-sep"></span><span class="ln-tag">Labs</span>${LABS.map(link).join('')}` +
    `<label class="ln-pack">Pack <select aria-label="Pack">${opts}<option value="+">+ New pack…</option></select></label>` +
    `<a class="ln-guide" href="${guideHref(current)}" target="_blank" rel="noopener" title="How to use this lab, in the README">Guide</a>`
}

/** Where the same page lives in another pack: '' is the army men game at the site root. */
export function packPath(current: string, to: string, base = '../', pack = PACK): string {
  const page = [GAME, ...LABS].find(p => p.id === current)?.path ?? ''
  return (pack ? base + '../' : base) + (to ? to + '/' : '') + page
}

/** The New pack box: a name and a starting look, sent to GitHub like a lab's Send to game. */
function newPackDialog(back: () => void) {
  const d = document.createElement('div'); d.className = 'ln-dlg'
  d.innerHTML = `<form><h2>New pack</h2>
    <p>A new version of the game with its own look, campaign, story and missions. Everything else starts as the army men game until you change it in the labs.</p>
    <label>Name (lower-case letters and digits; it becomes the address, e.g. /scifi/play/)<input name="n" autocomplete="off" maxlength="20" placeholder="scifi"></label>
    <label>Start from the look<select name="look"><option value="folder">Folder · army</option><option value="console">Console · sci-fi</option><option value="parchment">Parchment · medieval</option></select></label>
    <p class="ln-err"></p>
    <div class="ln-row"><button type="button" class="ln-no">Cancel</button><button class="ln-go">Send to game</button></div></form>`
  const f = d.querySelector('form')!, err = d.querySelector('.ln-err')!, close = () => { d.remove(); back() }
  d.querySelector('.ln-no')!.addEventListener('click', close)
  f.addEventListener('submit', async e => {
    e.preventDefault()
    const name = (f.elements.namedItem('n') as HTMLInputElement).value.trim(), look = (f.elements.namedItem('look') as HTMLSelectElement).value
    if (!PACK_NAME.test(name)) { err.textContent = 'Use 2 to 20 lower-case letters or digits, starting with a letter.'; return }
    if (PACKS.includes(name)) { err.textContent = `There is already a pack called ${name}.`; return }
    const tab = window.open('about:blank', '_blank')
    const it = await issueFor(`newpack@${name}`, `New pack ${name}`, [{ file: `src/packs/${name}/theme.ts`, path: ['NEW_PACK', look], value: name }], '')
    if (tab) { tab.opener = null; tab.location.href = it.url } else window.open(it.url, '_blank', 'noopener')
    d.remove(); back()
  })
  document.body.appendChild(d); (f.elements.namedItem('n') as HTMLInputElement).focus()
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
  const pick = nav.querySelector<HTMLSelectElement>('.ln-pack select')!
  pick.addEventListener('change', () => {
    if (pick.value === '+') newPackDialog(() => { pick.value = PACK }); else location.href = packPath(current, pick.value)
  })
  document.body.prepend(nav)
  document.body.classList.add('has-labnav')
}
