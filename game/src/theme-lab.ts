// The theme lab: the look of the menus and panels (src/data/theme.ts) as a panel style, colour
// pickers and font pickers, applied live to the real game in a phone frame and a laptop frame.
// Start from folder (army men), console (sci-fi) or parchment (medieval): src/data/theme-presets.ts.
// Send to game writes THEME in src/data/theme.ts; a theme pack keeps its own copy (packs.ts).
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { THEME, type PanelStyle, type Theme, type ThemeFont } from './data/theme'
import { THEME_PRESETS } from './data/theme-presets'
import { mountLabNav } from './ui/lab-nav'
import { smallEdits, wireSend, copySettings } from './ui/lab-send'
import { fontsHref, fontStack } from './ui/theme-css'
mountLabNav('theme')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-themelab'
const copy = <T,>(o: T): T => JSON.parse(JSON.stringify(o))

type ColorKey = keyof Theme['colors']
type BattleKey = keyof Theme['battle']
type FontKey = keyof Theme['fonts']
const COLOR_GROUPS: { head: string; note?: string; keys: [ColorKey, string, string?][] }[] = [
  { head: 'Battle screen', keys: [
    ['table', 'Background', 'Behind everything; also the phone status bar'], ['panel', 'Panels'], ['panel2', 'Panels, raised'], ['line', 'Borders'],
    ['text', 'Writing'], ['muted', 'Quiet writing'], ['alert', 'Alerts'],
    ['khaki', 'Your side', 'Buttons, chips, picked squads'], ['khakiDeep', 'Your side, dark'], ['ink', 'Writing on your-side buttons'],
    ['oliveDeep', 'Enemy, dark'], ['oliveText', 'Enemy writing'],
  ] },
  { head: 'Menu papers', note: 'The sheets: operations, briefing, requisition form, report, squad cards.', keys: [
    ['paper', 'Sheet'], ['paper2', 'Sheet, light'], ['manila', 'Folder'], ['manila2', 'Folder, dark', 'Tabs not picked'],
    ['paperHead', 'Headings'], ['paperInk', 'Writing'], ['paperSub', 'Second lines'], ['paperFaint', 'Greyed out', 'Locked, not earned'],
    ['ink2', 'Small print'], ['rule', 'Lines and rules'],
  ] },
  { head: 'Marks', keys: [['pencilK', 'Your marks', 'Notes, arrows, next'], ['pencilO', 'Enemy marks', 'Stamps, enemy arrows']] },
  { head: 'Desk', note: 'What the papers lie on.', keys: [['desk1', 'Top'], ['desk2', 'Bottom'], ['deskText', 'Links and buttons']] },
]
const BATTLE_GROUPS: { head: string; note?: string; keys: [BattleKey, string, string?][] }[] = [
  { head: 'Battlefield: vehicles', note: 'Trucks, troop trucks, wrecks and gun crews on the map (Screen: Battle). Soldiers and tanks are in the units lab.', keys: [
    ['khaki', 'Your paint'], ['khakiDeep', 'Your paint, dark'], ['khakiLight', 'Your paint, light'],
    ['olive', 'Enemy paint'], ['oliveDeep', 'Enemy paint, dark'], ['oliveLight', 'Enemy paint, light'],
    ['glass', 'Your windscreen'], ['glassOlive', 'Enemy windscreen'], ['tyre', 'Tyres'],
    ['wreck', 'Wreck'], ['wreckKhaki', 'Your wreck'], ['wreckOlive', 'Enemy wreck'], ['wreckHub', 'Wreck turret ring'],
    ['crewKhaki', 'Your gun crew'], ['crewOlive', 'Enemy gun crew'], ['gunMetal', 'Gun metal'],
  ] },
  { head: 'Battlefield: fire and marks', keys: [
    ['tracerKhaki', 'Your rifle shots'], ['tracerOlive', 'Enemy rifle shots'], ['mgKhaki', 'Your machine-gun shots'], ['mgOlive', 'Enemy machine-gun shots'],
    ['heldText', 'Enemy-held objective'], ['heldFill', 'Enemy-held circle'], ['tagBack', 'Map label backing'], ['tagText', 'Map label writing'], ['ghost', 'Last seen enemy'], ['mapEdge', 'Beyond the map edge'],
  ] },
]
const FONT_JOBS: [FontKey, string, string][] = [
  ['display', 'Headings', 'Big titles and buttons'], ['type', 'Paper writing', 'Briefings, lists, forms'], ['pencil', 'Hand notes', 'Next, done, notes'],
  ['body', 'Everything else', 'Panels, cards, links'], ['mono', 'Numbers', 'Timers, codes'],
]
/** Google Fonts that suit the three looks, with the weights each really has (asking for a weight a
 *  family lacks breaks the whole font link). Any other family can be typed in. */
const FONTS: { name: string; w: number[]; look: string }[] = [
  ...['Saira Stencil One', 'Black Ops One', 'Allerta Stencil', 'Special Elite', 'Permanent Marker', 'Bebas Neue'].map(name => ({ name, w: [400], look: 'Army' })),
  { name: 'Stardos Stencil', w: [400, 700], look: 'Army' }, { name: 'Barlow Condensed', w: [400, 500, 600, 700], look: 'Army' },
  { name: 'Oswald', w: [400, 500, 600, 700], look: 'Army' }, { name: 'IBM Plex Mono', w: [400, 500, 600, 700], look: 'Army' }, { name: 'Courier Prime', w: [400, 700], look: 'Army' },
  { name: 'Orbitron', w: [400, 500, 600, 700, 900], look: 'Sci-fi' }, { name: 'Rajdhani', w: [400, 500, 600, 700], look: 'Sci-fi' },
  { name: 'Exo 2', w: [400, 500, 600, 700, 900], look: 'Sci-fi' }, { name: 'Oxanium', w: [400, 500, 600, 700], look: 'Sci-fi' },
  { name: 'Chakra Petch', w: [400, 500, 600, 700], look: 'Sci-fi' }, { name: 'Space Mono', w: [400, 700], look: 'Sci-fi' }, { name: 'Teko', w: [400, 500, 600, 700], look: 'Sci-fi' },
  ...['Share Tech Mono', 'Audiowide', 'Michroma', 'Russo One', 'Electrolize', 'Aldrich', 'Major Mono Display'].map(name => ({ name, w: [400], look: 'Sci-fi' })),
  { name: 'Cinzel', w: [400, 500, 600, 700, 900], look: 'Medieval' }, { name: 'Cinzel Decorative', w: [400, 700, 900], look: 'Medieval' },
  { name: 'Alegreya Sans SC', w: [400, 500, 700, 900], look: 'Medieval' }, { name: 'EB Garamond', w: [400, 500, 600, 700], look: 'Medieval' },
  { name: 'Almendra', w: [400, 700], look: 'Medieval' }, { name: 'Grenze Gotisch', w: [400, 500, 600, 700, 900], look: 'Medieval' }, { name: 'UnifrakturCook', w: [700], look: 'Medieval' },
  ...['IM Fell English', 'IM Fell English SC', 'MedievalSharp', 'UnifrakturMaguntia', 'Pirata One', 'Uncial Antiqua', 'Metamorphous', 'Macondo'].map(name => ({ name, w: [400], look: 'Medieval' })),
]
const knownWeights = (name: string) => FONTS.find(f => f.name === name)?.w
/** The weights to fetch for a family: all it has from 400 up, or [] when 400 is its only one. */
const weightsFor = (name: string): number[] => { const w = (knownWeights(name) ?? [400]).filter(x => x >= 400); return w.length === 1 && w[0] === 400 ? [] : w }

// ---------------- settings ----------------
let S: Theme = copy(THEME)
try { const saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (saved?.colors && saved?.fonts && saved?.panel) S = { ...copy(THEME), ...saved, colors: { ...THEME.colors, ...saved.colors }, battle: { ...THEME.battle, ...saved.battle }, fonts: { ...THEME.fonts, ...saved.fonts }, buttons: { ...THEME.buttons, ...saved.buttons } } } catch (_) { /* */ }
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const edits = () => smallEdits('src/data/theme.ts', ['THEME'], S, THEME)

// ---------------- the controls ----------------
function head(box: HTMLElement, text: string, note?: string) {
  const h = document.createElement('h2'); h.textContent = text; box.appendChild(h)
  if (note) { const p = document.createElement('p'); p.className = 'note'; p.textContent = note; box.appendChild(p) }
}
function row(box: HTMLElement, key: string, label: string, help?: string) {
  const r = document.createElement('div'); r.className = 'row'; r.dataset.key = key
  r.innerHTML = `<label>${label}${help ? `<small>${help}</small>` : ''}</label>`; box.appendChild(r); return r
}
function build() {
  const box = $('ctls'); box.innerHTML = ''
  head(box, 'Panel style', 'The shape of the menus and panels. Colours below work with any style.')
  const r = row(box, 'panel', 'Style'), seg = document.createElement('span'); seg.className = 'seg'
  for (const [v, l] of [['folder', 'Folder'], ['console', 'Console'], ['parchment', 'Parchment']] as [PanelStyle, string][]) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.setAttribute('aria-pressed', String(S.panel === v))
    b.addEventListener('click', () => { S.panel = v; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); changed() })
    seg.appendChild(b)
  }
  r.appendChild(seg)
  head(box, 'Buttons', 'Every button in the menus and on the battle screen. Tag, banner and shield only fit the big go buttons; small buttons keep rounded corners. Sizes never change, so tapping stays easy.')
  const B = S.buttons as Record<string, string | number>
  const pick = (key: string, label: string, opts: [string, string][], help?: string) => {
    const rr = row(box, 'buttons.' + key, label, help), sg = document.createElement('span'); sg.className = 'seg'; rr.classList.add('wide')
    for (const [v, l] of opts) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.setAttribute('aria-pressed', String(B[key] === v))
      b.addEventListener('click', () => { B[key] = v; sg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); changed() })
      sg.appendChild(b)
    }
    rr.appendChild(sg)
  }
  const slide = (key: string, label: string, max: number, help?: string) => {
    const rr = row(box, 'buttons.' + key, label, help), i = document.createElement('input'), out = document.createElement('output')
    i.type = 'range'; i.min = '0'; i.max = String(max); i.step = '1'; i.value = String(B[key]); out.textContent = String(B[key])
    i.addEventListener('input', () => { B[key] = +i.value; out.textContent = i.value; changed() })
    const w = document.createElement('span'); w.className = 'slide'; w.append(i, out); rr.appendChild(w)
  }
  pick('shape', 'Shape', [['square', 'Square'], ['rounded', 'Rounded'], ['pill', 'Pill'], ['cut', 'Cut corners'], ['tag', 'Tag'], ['banner', 'Banner'], ['shield', 'Shield'], ['stitched', 'Stitched']])
  pick('finish', 'Finish', [['flat', 'Flat'], ['raised', 'Raised'], ['glow', 'Glow'], ['embossed', 'Embossed'], ['outline', 'Outline only']])
  slide('corner', 'Corner size', 12, 'Also the size of cut corners and points')
  slide('border', 'Border width', 4, 'Small buttons')
  pick('letters', 'Letters', [['asis', 'As designed'], ['caps', 'CAPITALS'], ['normal', 'Normal']])
  head(box, 'Shots', 'How shots look in flight. Their colours are under the battlefield colours.')
  const gr = row(box, 'shots.glow', 'Glow', '0 = plain thin tracers, 1 = bright energy bolts'), gi = document.createElement('input'), go = document.createElement('output')
  gi.type = 'range'; gi.min = '0'; gi.max = '1'; gi.step = '0.1'; gi.value = String(S.shots.glow); go.textContent = gi.value
  gi.addEventListener('input', () => { S.shots.glow = +gi.value; go.textContent = gi.value; changed() })
  const gw = document.createElement('span'); gw.className = 'slide'; gw.append(gi, go); gr.appendChild(gw)
  for (const g of COLOR_GROUPS) {
    head(box, g.head, g.note)
    for (const [k, label, help] of g.keys) {
      const rr = row(box, 'colors.' + k, label, help), i = document.createElement('input'); i.type = 'color'; i.value = S.colors[k]
      i.addEventListener('input', () => { S.colors[k] = i.value; changed() }); rr.appendChild(i)
    }
  }
  for (const g of BATTLE_GROUPS) {
    head(box, g.head, g.note)
    for (const [k, label, help] of g.keys) {
      const rr = row(box, 'battle.' + k, label, help), i = document.createElement('input'); i.type = 'color'; i.value = S.battle[k]
      i.addEventListener('input', () => { S.battle[k] = i.value; changed() }); rr.appendChild(i)
    }
  }
  head(box, 'Fonts', 'Pick from the list (grouped by look) or type any Google Fonts family name.')
  for (const [k, label, help] of FONT_JOBS) {
    const rr = row(box, 'fonts.' + k, label, help), f = S.fonts[k]
    const w = document.createElement('span'); w.className = 'font'
    const sel = document.createElement('select'), looks = [...new Set(FONTS.map(x => x.look))]
    const custom = !!f.google && !knownWeights(f.google)
    sel.innerHTML = looks.map(l => `<optgroup label="${l}">${FONTS.filter(x => x.look === l).map(x => `<option${x.name === f.google ? ' selected' : ''}>${x.name}</option>`).join('')}</optgroup>`).join('') + `<option value=""${custom ? ' selected' : ''}>Other…</option>`
    const txt = document.createElement('input'); txt.type = 'text'; txt.placeholder = 'Family name'; txt.value = custom ? f.google : ''; txt.hidden = !custom
    const sample = document.createElement('span'); sample.className = 'sample'; sample.textContent = 'Operation Turnstile 0123'; sample.style.fontFamily = fontStack(f)
    const put = (name: string) => { const nf: ThemeFont = { google: name, weights: weightsFor(name), fallback: f.fallback }; S.fonts[k] = nf; sample.style.fontFamily = fontStack(nf); changed() }
    sel.addEventListener('change', () => { txt.hidden = !!sel.value; if (sel.value) put(sel.value); else txt.focus() })
    txt.addEventListener('change', () => { if (txt.value.trim()) put(txt.value.trim()) })
    w.append(sel, txt); rr.appendChild(w); rr.querySelector('label')!.appendChild(sample)
  }
  marks()
}
function marks() {
  document.querySelectorAll<HTMLElement>('.row').forEach(r => {
    const k = r.dataset.key!, get = (o: any) => k.split('.').reduce((a, p) => a?.[p], o)
    r.classList.toggle('changed', !same(get(S), get(THEME)))
  })
}
/** The lab's own page loads every chosen font too, so the samples show them. */
function labFonts() {
  let link = document.querySelector<HTMLLinkElement>('link[data-lab-fonts]')
  if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.dataset.labFonts = ''; document.head.appendChild(link) }
  const href = fontsHref(S); if (link.href !== href) link.href = href
}
function changed() {
  marks(); labFonts(); $('copied').textContent = ''
  send({ theme: S })
  try { localStorage.setItem(SAVE, JSON.stringify(S)) } catch (_) { /* */ }
}

// ---------------- start from ----------------
for (const [id, label] of [['folder', 'Folder · army'], ['console', 'Console · sci-fi'], ['parchment', 'Parchment · medieval']] as [keyof typeof THEME_PRESETS, string][]) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label
  b.addEventListener('click', () => { S = copy(THEME_PRESETS[id]); build(); changed() })
  $('presets').appendChild(b)
}

// ---------------- the frames ----------------
const PHONES: [string, number, number][] = [['iPhone 13 · 390×844', 390, 844], ['iPhone SE · 375×667', 375, 667], ['Big Android · 412×915', 412, 915], ['Small · 320×568', 320, 568]]
const LAPTOPS: [string, number, number][] = [['1366×768', 1366, 768], ['1280×650 (short)', 1280, 650], ['1920×1080', 1920, 1080], ['1024×700 (small)', 1024, 700]]
const fill = (sel: HTMLSelectElement, list: [string, number, number][]) => { sel.innerHTML = list.map((l, i) => `<option value="${i}">${l[0]}</option>`).join('') }
fill($('phoneSize') as HTMLSelectElement, PHONES); fill($('lapSize') as HTMLSelectElement, LAPTOPS)
const phone = $('phone') as HTMLIFrameElement, lap = $('lap') as HTMLIFrameElement
phone.src = lap.src = '../play/index.html?themelab&playtest&quiet'
function layout() {
  const [, pw, ph] = PHONES[+($('phoneSize') as HTMLSelectElement).value], [, lw, lh] = LAPTOPS[+($('lapSize') as HTMLSelectElement).value]
  const view = ($('view') as HTMLSelectElement).value
  $('phoneFrame').hidden = view === 'lap'; $('lapFrame').hidden = view === 'phone'
  const area = $('frames').getBoundingClientRect(), availH = area.height - 30, availW = area.width - 16 - 24
  const ps = view === 'lap' ? 1 : Math.min(view === 'phone' ? 2 : 1, availH / ph, (availW * (view === 'phone' ? 1 : 0.36)) / pw)
  const ls = Math.min(1, availH / lh, (availW - (view === 'both' ? pw * ps : 0)) / lw)
  const fit = (scr: HTMLElement, fr: HTMLIFrameElement, w: number, h: number, s: number) => {
    fr.style.width = w + 'px'; fr.style.height = h + 'px'; fr.style.transform = `scale(${s})`
    scr.style.width = Math.round(w * s) + 12 + 'px'; scr.style.height = Math.round(h * s) + 12 + 'px'
  }
  fit($('phoneScreen'), phone, pw, ph, ps); fit($('lapScreen'), lap, lw, lh, ls)
  $('phoneCap').textContent = `Phone · ${Math.round(ps * 100)}%`; $('lapCap').textContent = `Laptop · ${Math.round(ls * 100)}%`
}
;['view', 'phoneSize', 'lapSize'].forEach(id => $(id).addEventListener('change', layout))
window.addEventListener('resize', layout)
const scr = $('screen') as HTMLSelectElement
function send(msg: any) { for (const f of [phone, lap]) f.contentWindow?.postMessage(copy(msg), '*') }
scr.addEventListener('change', () => send({ screen: scr.value }))
// each frame says when it's ready: give it the theme and the screen picked
window.addEventListener('message', e => { if (e.data?.themeReady) (e.source as Window)?.postMessage(copy({ theme: S, screen: scr.value }), '*') })

// ---------------- send / copy / reset ----------------
wireSend('theme', 'Theme lab', edits)
$('copy').addEventListener('click', async () => {
  const text = same(S, THEME) ? 'Theme lab: no changes.' : 'Theme lab (the whole theme, THEME in src/data/theme.ts):\n' + JSON.stringify(S, null, 1)
  await copySettings(text)
})
$('reset').addEventListener('click', () => { S = copy(THEME); build(); changed() })

build(); labFonts(); layout()
;(window as any).__theme = { get S() { return S }, edits }
