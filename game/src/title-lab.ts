// The title lab: the title screen (src/data/title.ts) and the chapter films (src/data/cinematics.ts), every
// setting as a slider, colour, switch or text box, applied live to the real game in a phone frame and a
// laptop frame. A film is held still at a moment on its time slider while it's tuned, and plays with sound
// on Play. New films start as a copy of another; films can be deleted too. Send to game or Copy settings.
// #swamp in the address opens on that film.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { THEMES } from './data/songs'
import { TITLE, titleDefaults, type TitleSettings } from './data/title'
import { CAMPAIGNS } from './data/briefings'
import { CINEMATICS, cineIds, type Cinematic, type CineLine } from './data/cinematics'
import { mountLabNav } from './ui/lab-nav'
import { labLink } from './ui/lab-link'
import { wireSend, copySettings, smallEdits } from './ui/lab-send'
mountLabNav('title')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-titlelab', SAVE_FILMS = 'kao-filmlab'

type Ctl =
  | { kind: 'head'; label: string }
  | { kind: 'bool'; path: string; label: string; help?: string }
  | { kind: 'range'; path: string; label: string; min: number; max: number; step: number; unit?: string; help?: string }
  | { kind: 'enum'; path: string; label: string; options: [string, string][]; help?: string; /** a song: link it to its card in the music lab */ song?: boolean }
  | { kind: 'color'; path: string; label: string; help?: string }
  | { kind: 'text'; path: string; label: string; help?: string; max?: number }
  | { kind: 'lines' }
type Row = Exclude<Ctl, { kind: 'head' } | { kind: 'lines' }>
const songs = Object.entries(THEMES).map(([id, t]) => [id, t.name] as [string, string])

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
  { kind: 'enum', path: 'music.theme', label: 'Theme', options: songs, song: true },
  { kind: 'range', path: 'music.fade', label: 'Fade out on Start', min: 0.3, max: 5, step: 0.1, unit: 's', help: 'Music and picture fade out together into the menu' },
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

// ---------------- the chapter films' controls ----------------
/** What each film's layers and colours are, far to near (data/cinematics.ts names them; ui/cinematic.ts paints them). */
const LAYER_NAMES: Record<string, string> = {
  sky: 'Sky', trees: 'Cypress trees', bank: 'Far bank, huts, barge', water: 'Wading men, boat', mist: 'Mist', shore: 'Near bank', reeds: 'Reeds at the lens',
  mesas: 'Mesas', oilfield: 'Oil field, roadblock, truck', sand: 'Open sand, tank and men', dust: 'Blowing dust', outpost: 'Near ground, big men', cactus: 'Cactus at the lens',
  peaks: 'Peaks', ridge: 'Ridge, bunker, cable car', snowfield: 'Snowfield, climbing men', slope: 'Near slope', pines: 'Pines at the lens', squall: 'Snow at the lens',
  skyline: 'Skyline, palace', avenue: 'Avenue, barricade', street: 'Street, middle men', rubble: 'Near rubble', ruins: 'Ruins at the lens',
}
const COLOUR_NAMES: Record<string, string> = {
  skyTop: 'Sky, top', skyMid: 'Sky, middle', skyLow: 'Sky, low', horizon: 'Horizon', sun: 'Sun', treesFar: 'Far trees', treesNear: 'Nearer trees',
  water: 'Water, far', waterMid: 'Water, middle', waterLow: 'Water, near', shore: 'Near bank', shoreShade: 'Near bank shade', reeds: 'Reeds',
  mesaFar: 'Far mesas', mesaNear: 'Nearer mesas', flat: 'Oil field ground', flatShade: 'Oil field ground shade', road: 'Road', sand: 'Open sand', sandShade: 'Open sand shade', outpost: 'Near ground', outpostShade: 'Near ground shade', cactus: 'Cactus',
  peaksFar: 'Far peaks', peaksNear: 'Nearer peaks', ridgeSnow: 'Ridge snow', ridgePines: 'Ridge pines', snow: 'Snowfield', snowShade: 'Snowfield shade', slope: 'Near slope', slopeShade: 'Near slope shade', pines: 'Near pines',
  cityFar: 'Far city', palace: 'Palace', cityNear: 'Nearer city', avenue: 'Avenue', buildings: 'Buildings', street: 'Street', streetShade: 'Street shade', rubble: 'Rubble', rubbleShade: 'Rubble shade', ruins: 'Ruins',
}
const words = (k: string) => k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase())
function filmCtls(C: Cinematic): Ctl[] {
  const all: Ctl[] = [
    { kind: 'text', path: 'name', label: 'Film name', max: 60, help: 'Only the labs show it' },
    { kind: 'head', label: 'Radio lines' },
    { kind: 'lines' },
    { kind: 'range', path: 'typing', label: 'Typing', min: 10, max: 100, step: 1, unit: 'ms', help: 'Milliseconds per letter' },
    { kind: 'head', label: 'Timing and music' },
    { kind: 'range', path: 'seconds', label: 'Whole film', min: 5, max: 45, step: 0.5, unit: 's', help: 'The camera spreads its travel over it' },
    { kind: 'range', path: 'chapterAt', label: 'Chapter title at', min: 1, max: 43, step: 0.1, unit: 's' },
    { kind: 'range', path: 'fade', label: 'Fade out', min: 0.2, max: 5, step: 0.1, unit: 's', help: 'Picture and music, at the end' },
    { kind: 'enum', path: 'music', label: 'Song', options: songs, song: true },
    { kind: 'head', label: 'Chapter title slam' },
    { kind: 'range', path: 'slam.size', label: 'Size', min: 0.5, max: 1.6, step: 0.05, unit: '×' },
    { kind: 'color', path: 'slam.colour', label: 'Colour' },
    { kind: 'range', path: 'slam.seconds', label: 'Slam speed', min: 0.15, max: 1.5, step: 0.01, unit: 's' },
    { kind: 'range', path: 'slam.from', label: 'Starts this big', min: 1, max: 6, step: 0.1, unit: '×' },
    { kind: 'range', path: 'slam.shake', label: 'Screen shake', min: 0, max: 4, step: 0.1, unit: '×', help: '0 = none' },
    { kind: 'head', label: 'Camera' },
    { kind: 'range', path: 'camera.sweep', label: 'Travel', min: 0, max: 3, step: 0.05, unit: '×', help: '0 = still' },
    { kind: 'range', path: 'camera.push', label: 'Push in', min: 1, max: 1.5, step: 0.01, unit: '×', help: '1 = none' },
    { kind: 'range', path: 'camera.horizon', label: 'Horizon (laptop)', min: 0.25, max: 0.75, step: 0.01, help: 'Share of the picture height' },
    { kind: 'range', path: 'camera.horizonPhone', label: 'Horizon (phone)', min: 0.25, max: 0.75, step: 0.01 },
    { kind: 'head', label: 'Scene' },
    { kind: 'range', path: 'look.nearSize', label: 'Near figures', min: 0.5, max: 2, step: 0.05, unit: '×' },
    { kind: 'range', path: 'look.midSize', label: 'Middle figures', min: 0.5, max: 2, step: 0.05, unit: '×' },
    { kind: 'range', path: 'look.flashes', label: 'Muzzle flashes', min: 0, max: 3, step: 0.1, unit: '×', help: '0 = none' },
    { kind: 'bool', path: 'look.smoke', label: 'Smoke columns' },
    { kind: 'range', path: 'look.mist', label: 'Mist', min: 0, max: 3, step: 0.1, unit: '×' },
    { kind: 'range', path: 'look.snow', label: 'Falling snow', min: 0, max: 4, step: 0.1, unit: '×' },
    { kind: 'range', path: 'look.grain', label: 'Film grain', min: 0, max: 3, step: 0.1, unit: '×' },
    { kind: 'range', path: 'look.vignette', label: 'Dark edges', min: 0, max: 1, step: 0.02 },
    { kind: 'head', label: 'Colours' },
    ...Object.keys(C.colours).map((k): Ctl => ({ kind: 'color', path: 'colours.' + k, label: COLOUR_NAMES[k] ?? words(k) })),
    { kind: 'head', label: 'Layer depth (how far each slides)' },
    ...Object.keys(C.depth).map((k): Ctl => ({ kind: 'range', path: 'depth.' + k, label: LAYER_NAMES[k] ?? words(k), min: 0, max: 2, step: 0.01 })),
  ]
  // a scene without smoke, mist or snow doesn't offer it
  return all.filter(c => c.kind === 'head' || c.kind === 'lines' || get(C, c.path) !== undefined)
}

// ---------------- settings: get, set, diff ----------------
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v))
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const isObj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v)
let S: TitleSettings = titleDefaults()
/** Every film as tuned here, new ones included; one deleted here is missing. */
let FILMS: Record<string, Cinematic> = copy(CINEMATICS)
/** What's being tuned: a film's id, or '' for the title screen. */
let film = ''
const cur = (): any => film ? FILMS[film] : S
const def = (): any => film ? CINEMATICS[film] : TITLE
function merge(base: any, over: any): any { for (const k of Object.keys(over || {})) { if (!(k in base)) continue; base[k] = isObj(base[k]) ? merge(base[k], over[k]) : over[k] } return base }
/** The game's films with the saved changes: null = deleted here, an id the game doesn't have = made here. */
function loadFilms(saved: Record<string, any>) {
  const out = copy(CINEMATICS)
  for (const [id, v] of Object.entries(saved)) {
    if (v === null) delete out[id]
    else if (Object.hasOwn(out, id)) merge(out[id], v)
    else if (v.scene && v.lines && v.colours) out[id] = v // changes to a film the game no longer has are dropped
  }
  return Object.keys(out).length ? out : copy(CINEMATICS)
}
try { const saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (saved) S = merge(titleDefaults(), saved) } catch (_) { /* */ }
try { const saved = JSON.parse(localStorage.getItem(SAVE_FILMS) || 'null'); if (saved) FILMS = loadFilms(saved) } catch (_) { FILMS = copy(CINEMATICS) }
if (Object.hasOwn(FILMS, location.hash.slice(1))) film = location.hash.slice(1)
function get(o: any, path: string): any { return path.split('.').reduce((a, k) => a?.[k], o) }
function set(path: string, val: any) { const ks = path.split('.'), last = ks.pop()!; get2(cur(), ks)[last] = val }
const get2 = (o: any, ks: string[]) => ks.reduce((a, k) => a[k], o)
const isChanged = (path: string) => !same(get(cur(), path), get(def(), path))
/** Only what differs from the game, in the settings' own shape (a list goes whole). */
function changes(now: any, was: any): any {
  const out: any = {}
  for (const k of Object.keys(now)) if (!same(now[k], was[k])) out[k] = isObj(now[k]) && isObj(was[k]) ? changes(now[k], was[k]) : now[k]
  return out
}
const diff = () => changes(S, TITLE), gone = () => cineIds().filter(id => !FILMS[id])
const filmDiff = () => ({ ...changes(FILMS, CINEMATICS), ...Object.fromEntries(gone().map(id => [id, null])) })

// ---------------- the controls ----------------
const songLink = (id: string) => labLink('Add, change or hear songs in the Music lab', 'music', id)
function build() {
  const box = $('ctls'); box.innerHTML = ''
  for (const c of film ? filmCtls(FILMS[film]) : CTLS) {
    if (c.kind === 'head') { const h = document.createElement('h2'); h.textContent = c.label; box.appendChild(h); continue }
    if (c.kind === 'lines') { box.appendChild(linesBox()); continue }
    const row = document.createElement('div'); row.className = 'row'; row.dataset.path = c.path
    const id = 'c-' + c.path.replace('.', '-')
    row.innerHTML = `<label for="${id}">${c.label}${c.help ? `<small>${c.help}</small>` : ''}${c.kind === 'enum' && c.song ? `<small class="song">${songLink(get(cur(), c.path))}</small>` : ''}</label>`
    const v = get(cur(), c.path)
    if (c.kind === 'bool') {
      const i = document.createElement('input'); i.type = 'checkbox'; i.id = id; i.checked = !!v
      i.addEventListener('change', () => { set(c.path, i.checked); changed(c) }); row.appendChild(i)
    } else if (c.kind === 'range') {
      const w = document.createElement('span'); w.className = 'rng'
      w.innerHTML = `<input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}"><output>${v}</output>`
      const i = w.querySelector('input')!, o = w.querySelector('output')!
      i.addEventListener('input', () => { set(c.path, +i.value); o.textContent = i.value; changed(c) }); row.appendChild(w)
    } else if (c.kind === 'color') {
      const i = document.createElement('input'); i.type = 'color'; i.id = id; i.value = v
      i.addEventListener('input', () => { set(c.path, i.value); changed(c) }); row.appendChild(i)
    } else if (c.kind === 'text') {
      const i = document.createElement('input'); i.type = 'text'; i.id = id; i.value = v; i.maxLength = c.max ?? 24
      i.addEventListener('input', () => { set(c.path, i.value); changed(c) }); row.appendChild(i)
    } else {
      const w = document.createElement('span'); w.className = 'seg'; w.id = id; w.setAttribute('role', 'group'); w.setAttribute('aria-label', c.label)
      for (const [val, lab] of c.options) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = lab; b.dataset.v = val
        b.setAttribute('aria-pressed', String(v === val))
        b.addEventListener('click', () => { set(c.path, val); w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (c.song) row.querySelector('.song')!.innerHTML = songLink(val); changed(c) })
        w.appendChild(b)
      }
      row.appendChild(w)
    }
    box.appendChild(row)
  }
  marks()
}
/** The film's radio lines: when, who, what. Pressing into one shows it on the film. */
function linesBox() {
  const wrap = document.createElement('div'); wrap.className = 'lines row'; wrap.dataset.path = 'lines'
  const L = FILMS[film].lines
  L.forEach((l, i) => {
    const d = document.createElement('div'); d.className = 'line'
    d.innerHTML = `<span class="lh"><input type="number" min="0" max="45" step="0.1" aria-label="Line ${i + 1}: seconds from the start" title="Seconds from the start"><span>s</span><input type="text" maxlength="24" aria-label="Line ${i + 1}: who speaks" title="Who speaks"><button type="button" title="Take this line out" aria-label="Take line ${i + 1} out">×</button></span><textarea rows="2" maxlength="160" aria-label="Line ${i + 1}: the words"></textarea><small class="warn" hidden></small>`
    const [at, from] = d.querySelectorAll('input'), text = d.querySelector('textarea')!
    at.value = String(l.at); from.value = l.from; text.value = l.text
    const show = () => seek(Math.min(lineEnd(l), Math.max(l.at, cutAt(l) - 0.05)))
    at.addEventListener('input', () => { if (at.value === '' || !isFinite(+at.value)) return; l.at = Math.max(0, +at.value); changed(); show() })
    from.addEventListener('input', () => { l.from = from.value; changed(); show() })
    text.addEventListener('input', () => { l.text = text.value.replace(/\n/g, ' '); changed(); show() })
    for (const el of [at, from, text]) el.addEventListener('focus', show)
    d.querySelector('button')!.addEventListener('click', () => { L.splice(L.indexOf(l), 1); build(); changed() })
    wrap.appendChild(d)
  })
  const add = document.createElement('button'); add.type = 'button'; add.textContent = '+ Add a line'
  add.addEventListener('click', () => {
    const last = L.reduce((m, l) => Math.max(m, lineEnd(l) + 1), 1)
    L.push({ at: +last.toFixed(1), from: L[L.length - 1]?.from ?? 'HQ', text: '' }); build(); changed()
    const t = document.querySelectorAll<HTMLElement>('.line textarea'); t[t.length - 1]?.focus()
  })
  wrap.appendChild(add); return wrap
}
/** When a line has finished typing out. */
const lineEnd = (l: CineLine) => l.at + (l.text.length + 1) * FILMS[film].typing / 1000
/** When a line is cleared: the next line starts, or the chapter title is about to slam in. */
const cutAt = (l: CineLine) => FILMS[film].lines.filter(o => o !== l && o.at >= l.at).reduce((m, o) => Math.min(m, o.at), FILMS[film].chapterAt - 0.3)
/** Says so under a line that is cut off before it finishes typing (by the next line, or the chapter title). */
function lineWarnings() {
  if (!film) return
  const C = FILMS[film]
  document.querySelectorAll<HTMLElement>('.line .warn').forEach((w, i) => {
    const l = C.lines[i]; if (!l) return
    const by = cutAt(l), slam = C.chapterAt - 0.3
    w.textContent = l.at >= slam ? 'Starts after the chapter title: it will be spoken over it.' : lineEnd(l) > by ? `Cut off: it finishes typing at ${lineEnd(l).toFixed(1)}s, but ${by < slam ? 'the next line starts' : 'the chapter title comes'} at ${by.toFixed(1)}s.` : ''
    w.hidden = !w.textContent
  })
}
function marks() {
  document.querySelectorAll<HTMLElement>('#what button[data-film]').forEach(b => { const C = FILMS[b.dataset.film!]; if (C) { b.textContent = shortName(C); b.title = C.name } })
  document.querySelectorAll<HTMLElement>('.row').forEach(r => r.classList.toggle('changed', isChanged(r.dataset.path!)))
  document.querySelectorAll<HTMLElement>('#what button').forEach(b => b.classList.toggle('changed', !!b.dataset.film ? !same(FILMS[b.dataset.film], CINEMATICS[b.dataset.film]) : !same(S, TITLE)))
  lineWarnings()
}
// repainting the layers takes a moment: wait for the slider to settle
let pending = 0
function changed(c?: Row) {
  marks(); $('copied').textContent = ''
  if (film) {
    // stop on a moment that shows what was touched
    const C = FILMS[film], p = c?.path ?? ''
    timeline()
    if (p === 'typing') { const l = C.lines[0]; if (l) at = l.at + 1 } else if (p === 'chapterAt' || p.startsWith('slam.')) at = C.chapterAt + 0.1
    else if (p === 'fade') at = C.seconds - C.fade / 2
    seek(at)
  } else { clearTimeout(pending); pending = window.setTimeout(() => send({ title: S }), 120) }
  try { localStorage.setItem(SAVE, JSON.stringify(diff())); localStorage.setItem(SAVE_FILMS, JSON.stringify(filmDiff())) } catch (_) { /* */ }
}

// ---------------- what's being tuned, and the film's time slider ----------------
const time = $('time') as HTMLInputElement
/** Where the film is held, seconds; and, while it plays, when it started and from where. */
let at = 5, playing: { t0: number; from: number } | null = null
const holdMsg = () => ({ film: { id: film, set: FILMS[film] }, at })
function stopClock() { playing = null; $('play').textContent = 'Play film' }
/** Hold the film still at t (stops it if it's playing). */
function seek(t: number) {
  stopClock(); at = Math.max(0, Math.min(FILMS[film].seconds, t)); clock(at)
  clearTimeout(pending); pending = window.setTimeout(() => send(holdMsg()), 60)
}
function clock(t: number) { time.value = String(t); $('timeOut').textContent = `${t.toFixed(1)}s of ${FILMS[film].seconds}s` }
function play(from: number) {
  clearTimeout(pending); playing = { t0: performance.now(), from }; $('play').textContent = 'Stop'
  send({ film: { id: film, set: FILMS[film] }, play: from }); requestAnimationFrame(tick)
}
function tick() {
  if (!playing) return
  const t = playing.from + (performance.now() - playing.t0) / 1000
  clock(Math.min(FILMS[film].seconds, t)); requestAnimationFrame(tick)
}
/** The slider's length and its marks: each radio line and the chapter title. */
function timeline() {
  const C = FILMS[film]; time.max = String(C.seconds)
  const mark = (t: number, cls: string, label: string) => `<i class="${cls}" style="left:${Math.min(100, t / C.seconds * 100)}%" title="${t}s: ${label}"></i>`
  $('ticks').innerHTML = C.lines.map((_, i) => mark(C.lines[i].at, '', `line ${i + 1}`)).join('') + mark(C.chapterAt, 'ch', 'chapter title') + mark(Math.max(0, C.seconds - C.fade), 'end', 'fade out')
}
time.addEventListener('input', () => seek(+time.value))
$('play').addEventListener('click', () => { if (playing) seek(at); else play(0) })
$('playHere').addEventListener('click', () => play(at))
function tune(id: string) {
  stopClock(); clearTimeout(pending)
  film = id; history.replaceState(null, '', id ? '#' + id : location.pathname + location.search)
  picker()
  $('titleBar').hidden = !!id; $('filmBar').hidden = !id
  $('reset').textContent = id ? 'Reset this film' : 'Reset title'; ($('reset') as HTMLButtonElement).hidden = !!id && !CINEMATICS[id]
  $('newBox').hidden = $('delBox').hidden = true; $('delFilm').hidden = !id
  build(); if (id) { timeline(); at = Math.min(5, FILMS[id].seconds); clock(at) }
  send(state())
}
/** What a frame needs to show what's being tuned. */
const state = () => film ? holdMsg() : { film: null, title: S }
/** 'Swamp (dawn on the bayou)' is Swamp on its button. */
const shortName = (C: Cinematic) => C.name.split(' (')[0].trim() || 'No name'
const escHtml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
function picker() {
  const btn = (id: string, label: string) => `<button type="button" data-film="${id}" aria-pressed="${film === id}">${escHtml(label)}</button>`
  $('what').innerHTML = btn('', 'Title screen') + '<span class="cap">Chapter films</span>' + Object.entries(FILMS).map(([id, C]) => btn(id, shortName(C))).join('')
    + gone().map(id => `<button type="button" class="gone" data-back="${id}" title="Deleted here; press to put it back"><s>${escHtml(shortName(CINEMATICS[id]))}</s> Put back</button>`).join('')
}
$('what').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return
  if (b.dataset.back) { FILMS[b.dataset.back] = copy(CINEMATICS[b.dataset.back]); tune(b.dataset.back); changed() } else tune(b.dataset.film ?? '')
})

// ---------------- new film, delete film ----------------
const newName = $('newName') as HTMLInputElement, newFrom = $('newFrom') as HTMLSelectElement
/** A film's id from its name: letters and digits, not taken by a film here or in the game. */
function newId(name: string) {
  const w = name.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim().split(/ +/).filter(Boolean)
  let base = w.map((x, i) => i ? x[0].toUpperCase() + x.slice(1).toLowerCase() : x.toLowerCase()).join('').slice(0, 24)
  if (!/^[a-z]/.test(base)) base = 'film' + base
  let id = base; for (let n = 2; id in FILMS || id in CINEMATICS; n++) id = base + n
  return id
}
$('newFilm').addEventListener('click', () => {
  $('delBox').hidden = true; $('newBox').hidden = !$('newBox').hidden; if ($('newBox').hidden) return
  newFrom.innerHTML = Object.entries(FILMS).map(([id, C]) => `<option value="${id}"${id === film ? ' selected' : ''}>${escHtml(shortName(C))}</option>`).join('')
  newName.value = ''; newName.focus()
})
$('newBox').addEventListener('submit', e => {
  e.preventDefault(); const name = newName.value.trim(); if (!name) { newName.focus(); return }
  const id = newId(name); FILMS[id] = { ...copy(FILMS[newFrom.value]), name }; tune(id); changed()
  $('copied').textContent = `Made ${shortName(FILMS[id])}. Send it to the game, then pick it for a chapter in the campaign lab.`
})
$('delFilm').addEventListener('click', () => {
  $('newBox').hidden = true; $('delBox').hidden = !$('delBox').hidden
  const last = Object.keys(FILMS).length < 2, used = CAMPAIGNS.filter(c => c.opening === film).map(c => c.title)
  $('delNote').textContent = last ? 'This is the only film left, and new films start as a copy of one, so it has to stay. To stop it playing, set the chapter\'s Opening film to None in the campaign lab.'
    : `Delete ${shortName(FILMS[film])}?${used.length ? ` It opens the chapter ${used.join(' and ')}, which will then have no film.` : ' No chapter uses it.'}${CINEMATICS[film] ? '' : ' It was never sent to the game, so it can\'t be put back.'}`
  $('delYes').hidden = last
})
$('delYes').addEventListener('click', () => { delete FILMS[film]; tune(''); changed() })
$('delNo').addEventListener('click', () => { $('delBox').hidden = true })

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
function send(msg: any) { for (const f of [phone, lap]) f.contentWindow?.postMessage(copy(msg), '*') }
// each frame says when it's ready; give it the current settings
window.addEventListener('message', e => {
  if (e.data?.titleReady) (e.source as Window)?.postMessage(copy(film ? state() : { title: S }), '*')
  // a film played to its end (or was tapped away in a frame): hold it again where it was
  if (e.data?.filmDone && playing) seek(at)
})
$('wake').addEventListener('click', () => send({ wake: true }))
$('sleep').addEventListener('click', () => send({ sleep: true }))

// ---------------- send / copy / reset ----------------
// lines go in the order they're spoken, without any left empty
const byTime = (C: Cinematic): Cinematic => ({ ...C, lines: C.lines.filter(l => l.text.trim()).sort((a, b) => a.at - b.at) })
wireSend('title', 'Title lab', () => [
  ...Object.keys(TITLE).flatMap(g => smallEdits('src/data/title.ts', ['TITLE', g], (S as any)[g], (TITLE as any)[g])),
  ...smallEdits('src/data/cinematics.ts', ['CINEMATICS'], Object.fromEntries(Object.entries(FILMS).map(([id, C]) => [id, byTime(C)])), CINEMATICS),
])
$('copy').addEventListener('click', async () => {
  const part = (name: string, d: object) => Object.keys(d).length ? `${name} (changes from the game):\n${JSON.stringify(d, null, 2)}` : ''
  await copySettings([part('Title lab', diff()), part('Title lab, chapter films', filmDiff())].filter(Boolean).join('\n\n') || 'Title lab: no changes.')
})
$('reset').addEventListener('click', () => { $('delBox').hidden = $('newBox').hidden = true; if (film) FILMS[film] = copy(CINEMATICS[film]); else S = titleDefaults(); build(); changed() })

tune(film); layout()
;(window as any).__title = { get S() { return S }, get films() { return FILMS }, diff, filmDiff }
