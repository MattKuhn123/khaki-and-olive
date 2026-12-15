// The HUD lab: every setting in src/data/hud.ts as a switch or slider, applied live to the real
// game running in a phone frame and a laptop frame. "Copy settings" gives the changes to paste to Claude.
import { HUD, hudDefaults, type HudSettings } from './data/hud'
import { mountLabNav } from './ui/lab-nav'
import { wireSend } from './ui/lab-send'
mountLabNav('hud')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-hudlab'

type Ctl =
  | { kind: 'head'; label: string }
  | { kind: 'bool'; path: string; label: string; help?: string }
  | { kind: 'range'; path: string; label: string; min: number; max: number; step: number; unit?: string; help?: string }
  | { kind: 'enum'; path: string; label: string; options: [string, string][]; help?: string }

const CTLS: Ctl[] = [
  { kind: 'head', label: 'Top strip' },
  { kind: 'bool', path: 'top.brand', label: 'Game name', help: 'Laptop only, top-left corner' },
  { kind: 'bool', path: 'top.objectiveChips', label: 'Objective chips', help: 'Who holds what, the wave timer' },
  { kind: 'bool', path: 'top.cpChip', label: 'Command points chip' },
  { kind: 'bool', path: 'top.lostChip', label: 'Specials lost chip' },
  { kind: 'bool', path: 'top.speedButton', label: 'Speed button' },
  { kind: 'head', label: 'Map' },
  { kind: 'bool', path: 'map.zoomButtons', label: 'Zoom buttons', help: '+ and − step between Out (icons) and In (figures) (the mouse wheel steps too; no pinch)' },
  { kind: 'enum', path: 'map.squadTags', label: 'Squad tags', options: [['full', 'Full'], ['picked', 'Picked'], ['letter', 'Letter'], ['off', 'Off']], help: 'Picked: words only over the squad you picked. Letters glow orange in a fight.' },
  { kind: 'head', label: 'Zoom levels' },
  { kind: 'range', path: 'zoom.phoneOut', label: 'Phone: Out (icons)', min: 0.4, max: 1.5, step: 0.025, unit: '×', help: '1 = the map fills the phone\'s height (on a Sandbox-sized map)' },
  { kind: 'range', path: 'zoom.phoneIn', label: 'Phone: In (figures)', min: 0.8, max: 3, step: 0.025, unit: '×' },
  { kind: 'range', path: 'zoom.laptopOut', label: 'Laptop: Out (icons)', min: 1, max: 2, step: 0.05, unit: '×', help: '1 = the whole Sandbox-sized map on screen' },
  { kind: 'range', path: 'zoom.laptopIn', label: 'Laptop: In (figures)', min: 1.2, max: 4.5, step: 0.05, unit: '×' },
  { kind: 'range', path: 'zoom.glide', label: 'Step glide', min: 0, max: 0.6, step: 0.05, unit: 's', help: '0 = snap' },
  { kind: 'head', label: 'Area select' },
  { kind: 'range', path: 'sweep.startPx', label: 'Circle at first', min: 10, max: 120, step: 2, unit: 'px', help: 'Hold with nobody picked: a circle grows; slide to paint, let go to pick' },
  { kind: 'range', path: 'sweep.maxPx', label: 'Circle at most', min: 30, max: 260, step: 5, unit: 'px' },
  { kind: 'range', path: 'sweep.phoneStartPx', label: 'Phone: circle at first', min: 10, max: 120, step: 2, unit: 'px' },
  { kind: 'range', path: 'sweep.phoneMaxPx', label: 'Phone: circle at most', min: 30, max: 260, step: 5, unit: 'px' },
  { kind: 'range', path: 'sweep.growSec', label: 'Grow time', min: 0, max: 2, step: 0.1, unit: 's', help: '0 = full size at once' },
  { kind: 'range', path: 'pick.doubleTapMs', label: 'Double-tap window', min: 150, max: 700, step: 25, unit: 'ms', help: 'Double-tap a squad or its card: every squad of that type' },
  { kind: 'head', label: 'Radio' },
  { kind: 'range', path: 'radio.phoneLines', label: 'Lines on phone', min: 0, max: 4, step: 1, help: '0 hides it; where-to-tap cues still show' },
  { kind: 'range', path: 'radio.laptopLines', label: 'Lines on laptop', min: 0, max: 12, step: 1 },
  { kind: 'range', path: 'radio.fontSize', label: 'Text size (phone)', min: 9, max: 15, step: 0.5, unit: 'px' },
  { kind: 'range', path: 'radio.laptopFontSize', label: 'Text size (laptop)', min: 10, max: 18, step: 0.5, unit: 'px' },
  { kind: 'range', path: 'radio.pinPhone', label: 'Red lines on phone', min: 0, max: 2, step: 1, help: 'Lines that need you (flares, armor, objectives slipping) stick on top' },
  { kind: 'range', path: 'radio.pinLaptop', label: 'Red lines on laptop', min: 0, max: 3, step: 1 },
  { kind: 'range', path: 'radio.actHold', label: 'Red line sticks for', min: 3, max: 30, step: 1, unit: 's', help: 'Flares and drills stay until dealt with' },
  { kind: 'range', path: 'radio.chatGap', label: 'Chatter gap', min: 0, max: 10, step: 0.5, unit: 's', help: 'Squad chatter sooner than this after the last is skipped' },
  { kind: 'range', path: 'radio.chatMerge', label: 'Fold repeats within', min: 0, max: 15, step: 1, unit: 's', help: 'Same kind of chatter folds into one line: Contact, C3, D4!' },
  { kind: 'head', label: 'Squad cards' },
  { kind: 'bool', path: 'squads.allCard', label: 'All card' },
  { kind: 'bool', path: 'squads.pips', label: 'Dot per man' },
  { kind: 'bool', path: 'squads.activity', label: 'What they’re doing', help: 'Moving, Pinned!, In cover…' },
  { kind: 'range', path: 'squads.nameSize', label: 'Name size (phone)', min: 10, max: 18, step: 0.5, unit: 'px' },
  { kind: 'range', path: 'squads.compactHeight', label: 'Tag card height (phone)', min: 26, max: 52, step: 2, unit: 'px', help: 'Taller is easier to tap but takes map' },
  { kind: 'enum', path: 'squads.fallBack', label: 'Fall back button', options: [['start', 'Start'], ['end', 'End'], ['off', 'Off']] },
  { kind: 'head', label: 'Call-ins and powers' },
  { kind: 'enum', path: 'calls.label', label: 'Words', options: [['none', 'None'], ['short', 'Short'], ['full', 'Full']] },
  { kind: 'bool', path: 'calls.counter', label: 'Count / cooldown' },
  { kind: 'range', path: 'calls.iconSize', label: 'Icon size', min: 14, max: 34, step: 1, unit: 'px' },
  { kind: 'range', path: 'calls.buttonHeight', label: 'Button height (phone)', min: 34, max: 80, step: 2, unit: 'px' },
  { kind: 'range', path: 'calls.gap', label: 'Gap', min: 0, max: 12, step: 1, unit: 'px' },
  { kind: 'bool', path: 'calls.powersOwnRow', label: 'Powers on their own row (phone)' },
  { kind: 'head', label: 'Phone order' },
  { kind: 'enum', path: 'phone.order', label: 'First under the map', options: [['squads,calls', 'Squads'], ['calls,squads', 'Call-ins']] },
  { kind: 'head', label: 'Laptop panel' },
  { kind: 'range', path: 'laptop.panelWidth', label: 'Panel width', min: 220, max: 460, step: 10, unit: 'px' },
  { kind: 'range', path: 'laptop.squadColumns', label: 'Squad columns', min: 1, max: 4, step: 1 },
  { kind: 'range', path: 'laptop.callColumns', label: 'Call-in columns', min: 3, max: 9, step: 1 },
]

// ---------------- settings: get, set, diff ----------------
let H: HudSettings = hudDefaults()
try { const saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (saved) H = merge(hudDefaults(), saved) } catch (_) { /* */ }
function merge(base: any, over: any): any { for (const k of Object.keys(over || {})) { if (!(k in base)) continue; base[k] = base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? merge(base[k], over[k]) : over[k] } return base }
function get(o: any, path: string): any { return path.split('.').reduce((a, k) => a?.[k], o) }
function set(path: string, val: any) { const ks = path.split('.'), last = ks.pop()!; ks.reduce((a: any, k) => a[k], H)[last] = val }
// the order setting is a list; the lab shows it as a two-way choice
const show = (o: any, path: string) => { const v = get(o, path); return Array.isArray(v) ? v.join(',') : v }
const parse = (path: string, s: string) => Array.isArray(get(HUD, path)) ? s.split(',') : s
const isChanged = (path: string) => String(show(H, path)) !== String(show(HUD, path))
function diff(): any {
  const out: any = {}
  for (const c of CTLS) if (c.kind !== 'head' && isChanged(c.path)) { const [g, k] = c.path.split('.'); (out[g] ||= {})[k] = get(H, c.path) }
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
    if (c.kind === 'bool') {
      const i = document.createElement('input'); i.type = 'checkbox'; i.id = id; i.checked = !!get(H, c.path)
      i.addEventListener('change', () => { set(c.path, i.checked); changed() }); row.appendChild(i)
    } else if (c.kind === 'range') {
      const w = document.createElement('span'); w.className = 'rng'
      w.innerHTML = `<input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${get(H, c.path)}"><output>${get(H, c.path)}</output>`
      const i = w.querySelector('input')!, o = w.querySelector('output')!
      i.addEventListener('input', () => { set(c.path, +i.value); o.textContent = i.value; changed() }); row.appendChild(w)
    } else {
      const w = document.createElement('span'); w.className = 'seg'; w.id = id; w.setAttribute('role', 'group'); w.setAttribute('aria-label', c.label)
      for (const [val, lab] of c.options) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = lab; b.dataset.v = val
        b.setAttribute('aria-pressed', String(show(H, c.path) === val))
        b.addEventListener('click', () => { set(c.path, parse(c.path, val)); w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); changed() })
        w.appendChild(b)
      }
      row.appendChild(w)
    }
    box.appendChild(row)
  }
  marks()
}
function marks() { document.querySelectorAll<HTMLElement>('.row').forEach(r => r.classList.toggle('changed', isChanged(r.dataset.path!))) }
function changed() {
  marks(); send({ hud: H }); $('copied').textContent = ''
  try { localStorage.setItem(SAVE, JSON.stringify(diff())) } catch (_) { /* */ }
}

// ---------------- the frames ----------------
const PHONES: [string, number, number][] = [['iPhone 13 · 390×844', 390, 844], ['iPhone SE · 375×667', 375, 667], ['Big Android · 412×915', 412, 915], ['Small · 320×568', 320, 568]]
const LAPTOPS: [string, number, number][] = [['1366×768', 1366, 768], ['1280×650 (short)', 1280, 650], ['1920×1080', 1920, 1080], ['1024×700 (small)', 1024, 700]]
const fill = (sel: HTMLSelectElement, list: [string, number, number][]) => { sel.innerHTML = list.map((l, i) => `<option value="${i}">${l[0]}</option>`).join('') }
fill($('phoneSize') as HTMLSelectElement, PHONES); fill($('lapSize') as HTMLSelectElement, LAPTOPS)
const phone = $('phone') as HTMLIFrameElement, lap = $('lap') as HTMLIFrameElement
const GAME = '../play/index.html?hudlab'
phone.src = GAME; lap.src = GAME
function layout() {
  const [, pw, ph] = PHONES[+($('phoneSize') as HTMLSelectElement).value], [, lw, lh] = LAPTOPS[+($('lapSize') as HTMLSelectElement).value]
  const view = ($('view') as HTMLSelectElement).value
  $('phoneFrame').hidden = view === 'lap'; $('lapFrame').hidden = view === 'phone'
  const area = $('frames').getBoundingClientRect(), availH = area.height - 30, availW = area.width - 16 - 24
  // the phone gets its full height if it can; the laptop takes the width that's left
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
// each game frame says when it's ready; give it the current settings
window.addEventListener('message', e => { if (e.data?.hudReady) (e.source as Window)?.postMessage(JSON.parse(JSON.stringify({ hud: H })), '*') })
$('restart').addEventListener('click', () => send({ restart: true }))

// ---------------- copy / reset ----------------
wireSend('hud', 'HUD lab', () => Object.entries(diff()).flatMap(([g, keys]) =>
  Object.entries(keys as object).map(([k, value]) => ({ file: 'src/data/hud.ts', path: ['HUD', g, k], value }))))
$('copy').addEventListener('click', async () => {
  const d = diff(), text = Object.keys(d).length ? 'HUD lab (changes from the game):\n' + JSON.stringify(d, null, 2) : 'HUD lab: no changes.'
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => { H = hudDefaults(); build(); changed() })

build(); layout()
;(window as any).__hud = { get H() { return H }, diff }
