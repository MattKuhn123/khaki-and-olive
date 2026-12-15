// The title lab: every setting in src/data/title.ts as a slider, colour, switch or text box, applied
// live to the real game's title screen in a phone frame and a laptop frame. Send to game or Copy settings.
import { THEMES } from './data/songs'
import { TITLE, titleDefaults, type TitleSettings } from './data/title'
import { mountLabNav } from './ui/lab-nav'
import { wireSend } from './ui/lab-send'
mountLabNav('title')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-titlelab'

type Ctl =
  | { kind: 'head'; label: string }
  | { kind: 'bool'; path: string; label: string; help?: string }
  | { kind: 'range'; path: string; label: string; min: number; max: number; step: number; unit?: string; help?: string }
  | { kind: 'enum'; path: string; label: string; options: [string, string][]; help?: string }
  | { kind: 'color'; path: string; label: string; help?: string }
  | { kind: 'text'; path: string; label: string; help?: string }

const CTLS: Ctl[] = [
  { kind: 'head', label: 'Title words' },
  { kind: 'text', path: 'logo.first', label: 'Top word', help: 'Shown in capitals' },
  { kind: 'text', path: 'logo.and', label: 'Between', help: 'The small line; empty hides it' },
  { kind: 'text', path: 'logo.second', label: 'Bottom word' },
  { kind: 'color', path: 'logo.khaki', label: 'Top word colour' },
  { kind: 'color', path: 'logo.olive', label: 'Bottom word colour' },
  { kind: 'range', path: 'logo.size', label: 'Size', min: 0.5, max: 1.6, step: 0.05, unit: '×' },
  { kind: 'range', path: 'logo.top', label: 'Gap above', min: 0, max: 40, step: 1, unit: '%', help: 'Share of the screen height' },
  { kind: 'range', path: 'logo.faint', label: 'Before the press', min: 0, max: 1, step: 0.02, help: 'How visible the title is while asleep (0 = hidden)' },
  { kind: 'head', label: 'Slam' },
  { kind: 'range', path: 'slam.seconds', label: 'Slam speed', min: 0.15, max: 1.5, step: 0.01, unit: 's' },
  { kind: 'range', path: 'slam.from', label: 'Starts this big', min: 1, max: 6, step: 0.1, unit: '×' },
  { kind: 'range', path: 'slam.shake', label: 'Screen shake', min: 0, max: 4, step: 0.1, unit: '×', help: '0 = none' },
  { kind: 'range', path: 'slam.startDelay', label: 'Start button after', min: 0, max: 3, step: 0.05, unit: 's' },
  { kind: 'head', label: 'Words and music' },
  { kind: 'text', path: 'words.press', label: 'Asleep text' },
  { kind: 'text', path: 'words.start', label: 'Start button' },
  { kind: 'range', path: 'words.blink', label: 'Blink', min: 0.4, max: 4, step: 0.1, unit: 's' },
  { kind: 'enum', path: 'music.theme', label: 'Theme', options: Object.entries(THEMES).map(([id, t]) => [id, t.name] as [string, string]), help: 'Songs in the soundtrack (add or remove them in the music lab)' },
  { kind: 'range', path: 'music.outroFrom', label: 'Outro from bar', min: 0, max: 40, step: 1, help: 'Start jumps here when pressed (counted from 0)' },
  { kind: 'range', path: 'music.outroTo', label: 'Outro stops at bar', min: 0, max: 40, step: 1 },
  { kind: 'head', label: 'Camera pan' },
  { kind: 'range', path: 'pan.seconds', label: 'One sweep', min: 8, max: 120, step: 1, unit: 's' },
  { kind: 'range', path: 'pan.sweep', label: 'Travel', min: 0, max: 3, step: 0.05, unit: '×', help: '0 = still' },
  { kind: 'enum', path: 'pan.ease', label: 'Motion', options: [['ease-in-out', 'Eased'], ['linear', 'Steady']] },
  { kind: 'head', label: 'Layer depth (how far each slides)' },
  { kind: 'range', path: 'depth.sky', label: 'Sky', min: 0, max: 1.5, step: 0.01 },
  { kind: 'range', path: 'depth.mesas', label: 'Far mesas + bombers', min: 0, max: 1.5, step: 0.01 },
  { kind: 'range', path: 'depth.ridge', label: 'Olive ridge', min: 0, max: 1.5, step: 0.01 },
  { kind: 'range', path: 'depth.dune', label: 'Mid dune', min: 0, max: 1.5, step: 0.01 },
  { kind: 'range', path: 'depth.charge', label: 'Near charge', min: 0, max: 1.5, step: 0.01 },
  { kind: 'range', path: 'depth.wire', label: 'Foreground wire', min: 0, max: 1.5, step: 0.01 },
  { kind: 'head', label: 'Dusk sky' },
  { kind: 'color', path: 'sky.top', label: 'Top' },
  { kind: 'color', path: 'sky.mid', label: 'Middle' },
  { kind: 'color', path: 'sky.low', label: 'Low' },
  { kind: 'color', path: 'sky.horizon', label: 'Horizon' },
  { kind: 'color', path: 'sky.sun', label: 'Sun' },
  { kind: 'range', path: 'sky.sunSize', label: 'Sun size', min: 0, max: 140, step: 1 },
  { kind: 'range', path: 'sky.sunGlow', label: 'Sun glow', min: 0, max: 1, step: 0.01 },
  { kind: 'range', path: 'sky.sunHeight', label: 'Sun height', min: -40, max: 300, step: 1, help: 'Above the horizon; below 0 it sets behind the mesas' },
  { kind: 'range', path: 'sky.sunAcross', label: 'Sun across', min: 0, max: 1, step: 0.01 },
  { kind: 'head', label: 'Ground' },
  { kind: 'range', path: 'ground.horizon', label: 'Horizon (laptop)', min: 0.3, max: 0.8, step: 0.01, help: 'Share of the screen height' },
  { kind: 'range', path: 'ground.horizonPhone', label: 'Horizon (phone)', min: 0.3, max: 0.8, step: 0.01 },
  { kind: 'color', path: 'ground.mesaFar', label: 'Far mesas' },
  { kind: 'color', path: 'ground.mesaNear', label: 'Near mesas' },
  { kind: 'color', path: 'ground.ridgeSand', label: 'Ridge sand' },
  { kind: 'color', path: 'ground.ridgeShade', label: 'Ridge shade' },
  { kind: 'color', path: 'ground.duneSand', label: 'Mid dune sand' },
  { kind: 'color', path: 'ground.duneShade', label: 'Mid dune shade' },
  { kind: 'color', path: 'ground.chargeSand', label: 'Near sand' },
  { kind: 'color', path: 'ground.chargeShade', label: 'Near shade' },
  { kind: 'head', label: 'Scene' },
  { kind: 'range', path: 'scene.chargeSize', label: 'Near figures', min: 0.5, max: 2, step: 0.05, unit: '×' },
  { kind: 'range', path: 'scene.duneSize', label: 'Middle figures', min: 0.5, max: 2, step: 0.05, unit: '×' },
  { kind: 'bool', path: 'scene.smoke', label: 'Smoke columns', help: 'Rising from the far fighting' },
  { kind: 'bool', path: 'scene.bombers', label: 'Bombers' },
  { kind: 'range', path: 'scene.grain', label: 'Film grain', min: 0, max: 3, step: 0.1, unit: '×' },
  { kind: 'range', path: 'scene.vignette', label: 'Dark edges', min: 0, max: 1, step: 0.02 },
]

// ---------------- settings: get, set, diff ----------------
let S: TitleSettings = titleDefaults()
function merge(base: any, over: any): any { for (const k of Object.keys(over || {})) { if (!(k in base)) continue; base[k] = base[k] && typeof base[k] === 'object' ? merge(base[k], over[k]) : over[k] } return base }
try { const saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (saved) S = merge(titleDefaults(), saved) } catch (_) { /* */ }
function get(o: any, path: string): any { return path.split('.').reduce((a, k) => a?.[k], o) }
function set(path: string, val: any) { const [g, k] = path.split('.'); (S as any)[g][k] = val }
const isChanged = (path: string) => get(S, path) !== get(TITLE, path)
function diff(): any {
  const out: any = {}
  for (const c of CTLS) if (c.kind !== 'head' && isChanged(c.path)) { const [g, k] = c.path.split('.'); (out[g] ||= {})[k] = get(S, c.path) }
  return out
}

// ---------------- the controls ----------------
function build() {
  const box = $('ctls'); box.innerHTML = ''
  for (const c of CTLS) {
    if (c.kind === 'head') { const h = document.createElement('h2'); h.textContent = c.label; box.appendChild(h); continue }
    const row = document.createElement('div'); row.className = 'row'; row.dataset.path = c.path
    const id = 'c-' + c.path.replace('.', '-')
    row.innerHTML = `<label for="${id}">${c.label}${c.help ? `<small>${c.help}</small>` : ''}</label>`
    const v = get(S, c.path)
    if (c.kind === 'bool') {
      const i = document.createElement('input'); i.type = 'checkbox'; i.id = id; i.checked = !!v
      i.addEventListener('change', () => { set(c.path, i.checked); changed() }); row.appendChild(i)
    } else if (c.kind === 'range') {
      const w = document.createElement('span'); w.className = 'rng'
      w.innerHTML = `<input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}"><output>${v}</output>`
      const i = w.querySelector('input')!, o = w.querySelector('output')!
      i.addEventListener('input', () => { set(c.path, +i.value); o.textContent = i.value; changed() }); row.appendChild(w)
    } else if (c.kind === 'color') {
      const i = document.createElement('input'); i.type = 'color'; i.id = id; i.value = v
      i.addEventListener('input', () => { set(c.path, i.value); changed() }); row.appendChild(i)
    } else if (c.kind === 'text') {
      const i = document.createElement('input'); i.type = 'text'; i.id = id; i.value = v; i.maxLength = 24
      i.addEventListener('input', () => { set(c.path, i.value); changed() }); row.appendChild(i)
    } else {
      const w = document.createElement('span'); w.className = 'seg'; w.id = id; w.setAttribute('role', 'group'); w.setAttribute('aria-label', c.label)
      for (const [val, lab] of c.options) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = lab; b.dataset.v = val
        b.setAttribute('aria-pressed', String(v === val))
        b.addEventListener('click', () => { set(c.path, val); w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); changed() })
        w.appendChild(b)
      }
      row.appendChild(w)
    }
    box.appendChild(row)
  }
  marks()
}
function marks() { document.querySelectorAll<HTMLElement>('.row').forEach(r => r.classList.toggle('changed', isChanged(r.dataset.path!))) }
// repainting the six layers takes a moment: wait for the slider to settle
let pending = 0
function changed() {
  marks(); $('copied').textContent = ''
  clearTimeout(pending); pending = window.setTimeout(() => send({ title: S }), 120)
  try { localStorage.setItem(SAVE, JSON.stringify(diff())) } catch (_) { /* */ }
}

// ---------------- the frames ----------------
const PHONES: [string, number, number][] = [['iPhone 13 · 390×844', 390, 844], ['iPhone SE · 375×667', 375, 667], ['Big Android · 412×915', 412, 915], ['Small · 320×568', 320, 568]]
const LAPTOPS: [string, number, number][] = [['1366×768', 1366, 768], ['1280×650 (short)', 1280, 650], ['1920×1080', 1920, 1080], ['1024×700 (small)', 1024, 700]]
const fill = (sel: HTMLSelectElement, list: [string, number, number][]) => { sel.innerHTML = list.map((l, i) => `<option value="${i}">${l[0]}</option>`).join('') }
fill($('phoneSize') as HTMLSelectElement, PHONES); fill($('lapSize') as HTMLSelectElement, LAPTOPS)
const phone = $('phone') as HTMLIFrameElement, lap = $('lap') as HTMLIFrameElement
// only the laptop frame plays sound, so the two don't play the theme over each other
phone.src = '../play/index.html?titlelab&quiet'; lap.src = '../play/index.html?titlelab'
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
function send(msg: any) { for (const f of [phone, lap]) f.contentWindow?.postMessage(JSON.parse(JSON.stringify(msg)), '*') }
// each frame says when it's ready; give it the current settings
window.addEventListener('message', e => { if (e.data?.titleReady) (e.source as Window)?.postMessage(JSON.parse(JSON.stringify({ title: S })), '*') })
$('wake').addEventListener('click', () => send({ wake: true }))
$('sleep').addEventListener('click', () => send({ sleep: true }))

// ---------------- send / copy / reset ----------------
wireSend('title', 'Title lab', () => Object.entries(diff()).flatMap(([g, keys]) =>
  Object.entries(keys as object).map(([k, value]) => ({ file: 'src/data/title.ts', path: ['TITLE', g, k], value }))))
$('copy').addEventListener('click', async () => {
  const d = diff(), text = Object.keys(d).length ? 'Title lab (changes from the game):\n' + JSON.stringify(d, null, 2) : 'Title lab: no changes.'
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => { S = titleDefaults(); build(); changed() })

build(); layout()
;(window as any).__title = { get S() { return S }, diff }
