// The powers lab: every setting for the eight support powers in one place. Numbers come from
// STATS.powers (plus the command-point and squad-request rules); names, words, colours, sounds
// and HUD icons come from data/powers.ts. The controls edit those same objects, so the test
// field (the real sim and renderer) plays each drop exactly as the game would.
// "Copy settings" copies the changes out (README, Copy settings); Send to game puts them in the game.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { audioInit, sfx } from './audio/audio'
import { guardSliders } from './lab-touch'
import { HUD } from './data/hud'
import { fill, POWERS, type MachinePart, type PowerLook } from './data/powers'
import { PART_FIELDS, VISUAL_FIELDS } from './data/power-visuals-info'
import { SOUNDS } from './data/sounds'
import { bodyOf, STATS, type PowerId, type UnitKind } from './data/stats'
import type { MissionDef, ObstacleSpec } from './missions/types'
import { Renderer } from './render/renderer'
import { dropPickup } from './sim/pickups'
import { DT, Sim } from './sim/sim'
import type { Unit } from './sim/types'
import { ICON_GALLERY } from './ui/power-icon-gallery'
import { mountLabNav } from './ui/lab-nav'
import { labLink, labOpen, mapLinks, onLabOpen } from './ui/lab-link'
import { keyEdits, wireSend, copySettings } from './ui/lab-send'
mountLabNav('powers')

const $ = (id: string) => document.getElementById(id)!
const IDS = Object.keys(STATS.powers) as PowerId[]
const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o))
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const svg = (path: string, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${esc(path)}"/></svg>`

// ---------------- what can be tuned ----------------
// The two roots the lab edits, and their game values to compare against.
const ROOTS = { stats: STATS as any, look: POWERS as any }
const DEF = { stats: clone({ powers: STATS.powers, commandPoints: STATS.commandPoints, requests: STATS.requests, pickups: STATS.pickups }) as any, look: clone(POWERS) as any }
type Root = keyof typeof ROOTS

interface Num { f: string; label: string; help?: string; int?: boolean; max?: number; step?: number }
const EFFECT: Record<PowerId, Num[]> = {
  uav: [{ f: 'radius', label: 'Reveals within (px)' }, { f: 'duration', label: 'Lasts (s)' }],
  smoke: [{ f: 'radius', label: 'Cloud radius (px)' }, { f: 'duration', label: 'Lasts (s)' }, { f: 'fadeIn', label: 'Blooms in (s)', help: 'Before this it doesn’t block sight yet' }],
  supply: [{ f: 'radius', label: 'Patches up men within (px)', help: 'Back to full health, pinning gone' }, { f: 'specialCooldownCut', label: 'Call-ins ready sooner by (s)' }, { f: 'fall', label: 'Crate floats down for (s)' }],
  arty: [{ f: 'shells', label: 'Shells', int: true }, { f: 'spread', label: 'Scatter on a plain tap (px)' }, { f: 'minSpread', label: 'Tightest drag (px)' }, { f: 'maxSpread', label: 'Widest drag (px)' }, { f: 'radius', label: 'Blast radius (px)' }, { f: 'damage', label: 'Damage per shell', help: 'A rifleman has ' + STATS.units.rifle.hp + ' health, a tank ' + STATS.units.tank.hp },
    { f: 'delay', label: 'First shell lands after (s)' }, { f: 'gap', label: 'Seconds between shells' }],
  napalm: [{ f: 'fires', label: 'Fires in the line', int: true }, { f: 'fireGap', label: 'Gap between fires (px)' }, { f: 'radius', label: 'Fire radius (px)' }, { f: 'burn', label: 'Burns for (s)' },
    { f: 'damage', label: 'Damage, 4 times a second' }, { f: 'vsArmor', label: 'Damage x vs tanks', max: 2 }, { f: 'pin', label: 'Pinning per burn', max: 1 }, { f: 'planeSpeed', label: 'Plane speed (px/s)' }],
  para: [{ f: 'spread', label: 'Landing ring size (px)' }, { f: 'fall', label: 'Float down for (s)' }, { f: 'planeSpeed', label: 'Plane speed (px/s)' }],
  air: [{ f: 'bombs', label: 'Bombs', int: true }, { f: 'bombGap', label: 'Gap between bombs (px)' }, { f: 'scatter', label: 'Bombs drift sideways up to (px)' }, { f: 'radius', label: 'Blast radius (px)' },
    { f: 'damage', label: 'Damage per bomb', help: 'A rifleman has ' + STATS.units.rifle.hp + ' health, a tank ' + STATS.units.tank.hp }, { f: 'planeSpeed', label: 'Plane speed (px/s)' }],
  heli: [{ f: 'helis', label: 'Helicopters', int: true }, { f: 'radius', label: 'Shoots olive within (px)' }, { f: 'duration', label: 'Hovers and fires for (s)' }, { f: 'spread', label: 'Helis hover this far round the mark (px)' },
    { f: 'rate', label: 'Seconds between rounds (each heli)', step: 0.01 }, { f: 'accuracy', label: 'Hit chance per round', max: 1 }, { f: 'damage', label: 'Damage per round', help: 'A rifleman has ' + STATS.units.rifle.hp + ' health' },
    { f: 'vsArmor', label: 'Damage x vs tanks', max: 1 }, { f: 'pin', label: 'Pinning per round', max: 1 }, { f: 'speed', label: 'Flying speed (px/s)' },
    { f: 'hp', label: 'Health of each heli' }, { f: 'aaHit', label: 'Olive MGs and bazookas hit a heli this often', max: 1 }, { f: 'bulletDamage', label: 'Heli takes x of bullet damage', max: 1, help: 'Bazooka rockets hit in full' },
    { f: 'smokeAt', label: 'Breaks off and flies home at this share of health', max: 1 }, { f: 'fall', label: 'Spins down for (s) when shot down' }, { f: 'crashRadius', label: 'Crash blast radius (px)' }, { f: 'crashDamage', label: 'Crash damage' }],
}
const COST_KEYS = ['kind', 'cooldown', 'firstReady', 'cost']
const CP_RULES: Num[] = [{ f: 'start', label: 'Command points at the start' }, { f: 'perKill', label: 'Earned per olive killed', max: 2, step: 0.05 }, { f: 'perCapture', label: 'Earned per point captured' },
  { f: 'perWave', label: 'Earned per wave beaten' }, { f: 'max', label: 'Most you can hold' }, { f: 'lockout', label: 'After a CP power, it rests for (s)' }]
const REQ_RULES: Num[] = [{ f: 'range', label: 'Squads ask about enemies within (px)' }, { f: 'expire', label: 'Marker stays on the map (s)' }, { f: 'gap', label: 'No new request sooner than (s)' },
  { f: 'squadGap', label: 'A squad waits before asking again (s)' }, { f: 'losing', label: 'Asks for help when down to this share of men', max: 1, step: 0.05 },
  { f: 'blind', label: 'Shot at by unseen enemies within (s)', max: 10 }, { f: 'check', label: 'Squads look for trouble every (s)', max: 5, step: 0.25 }]
const CRATE_RULES: Num[] = [{ f: 'share', label: 'Health crate: gives back this share of full strength', max: 1, step: 0.05, help: 'Wounds first, then missing men' },
  { f: 'cp', label: 'Points crate: command points in it', int: true, max: 15 },
  { f: 'cpEvery', label: 'One in every … crates holds points', int: true, max: 12, help: '1 = all of them, 0 = never. The rest are health' }, { f: 'every', label: 'Squads: one crate for every … wiped out', int: true, max: 12, help: 'Lower is more often. 1 = every squad, 0 = never' },
  { f: 'everyVehicle', label: 'Tanks and trucks: one crate for every … destroyed', int: true, max: 12, help: '1 = every one, 0 = never' },
  { f: 'reach', label: 'Picked up within (px)', max: 120 }, { f: 'fetch', label: 'A quiet squad sends a man for one within (px)', max: 300 }, { f: 'life', label: 'Lies there for (s)', max: 120 }]
function cratePane() {
  head('Supply crates beaten enemies leave behind')
  for (const n of CRATE_RULES) numRow('stats', ['pickups', n.f], n)
}
const COLORS: [keyof PowerLook, string][] = [['color', 'Callout text over the map'], ['ring', 'Rings (and the UAV drone)'], ['cloud', 'Smoke cloud'], ['flame', 'Flames'], ['core', 'Flame centre'], ['canopy', 'Parachutes'], ['crate', 'Crate'], ['plane', 'Plane'], ['heli', 'Gunships']]
const WORDS: [keyof PowerLook, string, string][] = [
  ['name', 'Full name', 'Briefing, quartermaster, tooltips'], ['short', 'Short label', 'Under the button when the HUD shows short words'], ['key', 'Keyboard key', ''],
  ['what', 'Requisition form line', 'One line under its name on the requisition form'], ['hint', 'Hint while it’s armed', '<b>…</b> makes bold'], ['radio', 'HQ radio call', ''], ['callout', 'Word over the map', 'Where it lands'],
  ['landed', 'Word when it lands', ''], ['landedRadio', 'Radio when it lands', ''],
]
/** Other sounds a power makes on its own (from the explosions and fires it causes). */
const OTHER_SOUNDS: Record<PowerId, string> = {
  uav: '', smoke: '', supply: '', para: '', heli: 'Each round fires a Minigun rip; men hit melt (Melting); a shot-down heli lands as an Explosion.',
  arty: 'Each shell whistles (Shell whistle) then lands (Explosion).', napalm: 'Each fire catches with a Napalm whoosh; men in it melt (Melting).', air: 'Each bomb lands as an Explosion.',
}

// ---------------- reading, writing, diffing ----------------
const get = (o: any, p: string[]) => p.reduce((a, k) => a?.[k], o)
function setPath(root: Root, p: string[], v: unknown) {
  const o = get(ROOTS[root], p.slice(0, -1)), k = p[p.length - 1]
  if (v === null) delete o[k]; else o[k] = v
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
/** Every leaf path under an object (lists count as one value). */
function leaves(o: any, pre: string[] = []): string[][] {
  if (o === null || typeof o !== 'object' || Array.isArray(o)) return [pre]
  return Object.keys(o).flatMap(k => leaves(o[k], [...pre, k]))
}
/** Changed values as dotted paths; null means "taken out" (a timer power's cooldown after it became a CP power). */
function diff(): Record<Root, Record<string, unknown>> {
  const out = { stats: {} as Record<string, unknown>, look: {} as Record<string, unknown> }
  for (const root of ['stats', 'look'] as Root[]) {
    const cur = root === 'stats' ? { powers: STATS.powers, commandPoints: STATS.commandPoints, requests: STATS.requests, pickups: STATS.pickups } : POWERS
    const paths = new Map<string, string[]>()
    for (const p of [...leaves(DEF[root]), ...leaves(cur)]) paths.set(p.join('.'), p)
    for (const [k, p] of paths) { const a = get(cur, p), b = get(DEF[root], p); if (!same(a, b)) out[root][k] = a === undefined ? null : a }
  }
  return out
}
const changedPaths = () => { const d = diff(); return [...Object.keys(d.stats).map(k => 'stats.' + k), ...Object.keys(d.look).map(k => 'look.' + k)] }
const isChanged = (root: Root, p: string[]) => !same(get(root === 'stats' ? STATS : POWERS, p), get(DEF[root], p))

// ---------------- saved tinkering ----------------
const SAVE = 'kao-powers-lab'
let sel: PowerId = 'arty', tab = 'Effect', target = 'squad'
/** The last entry of the list is not a power: the crates the enemy leaves behind (STATS.pickups). */
let crates = false
const CRATE_ICON = 'M4 6h16v13H4zM12 9v7M8.5 12.5h7'
try {
  const s = JSON.parse(localStorage.getItem(SAVE) || 'null')
  if (s) {
    for (const root of ['stats', 'look'] as Root[]) for (const [k, v] of Object.entries(s[root] ?? {})) {
      const p = k.split('.'); if (get(DEF[root], p.slice(0, -1)) !== undefined || get(ROOTS[root], p.slice(0, -1)) !== undefined) setPath(root, p, v)
    }
    if (IDS.includes(s.sel)) sel = s.sel
    if (s.crates) crates = true
    if (s.tab) tab = s.tab
    if (s.target) target = s.target
  }
} catch (_) { /* start from the game */ }
{ const [k] = labOpen(); if (IDS.includes(k as PowerId)) { sel = k as PowerId; crates = false } else if (k === 'crates') crates = true }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ ...diff(), sel, crates, tab, target })) } catch (_) { /* private mode */ } }

// ---------------- the list of powers ----------------
const P = (k: PowerId) => STATS.powers[k] as any
const costText = (k: PowerId) => P(k).kind === 'timer' ? `Timer · every ${P(k).cooldown} s` : `${P(k).cost} CP`
function buildList() {
  const box = $('list'); box.innerHTML = ''
  const ch = changedPaths()
  for (const k of IDS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.setAttribute('aria-pressed', String(k === sel && !crates))
    const dirty = ch.some(c => c.startsWith(`stats.powers.${k}.`) || c.startsWith(`look.${k}.`))
    b.innerHTML = `${svg(POWERS[k].icon, 26)}<b>${esc(POWERS[k].name)}${dirty ? ' <span class="dot" title="Changed">●</span>' : ''}</b><small>${costText(k)}</small>`
    b.addEventListener('click', () => pickEntry(k))
    box.appendChild(b)
  }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.setAttribute('aria-pressed', String(crates))
  b.innerHTML = `${svg(CRATE_ICON, 26)}<b>Enemy crates${ch.some(c => c.startsWith('stats.pickups.')) ? ' <span class="dot" title="Changed">●</span>' : ''}</b><small>Health ${Math.round(STATS.pickups.share * 100)}% · points ${STATS.pickups.cp}</small>`
  b.addEventListener('click', () => pickEntry('crates'))
  box.appendChild(b)
}
function pickEntry(k: PowerId | 'crates') {
  crates = k === 'crates'; if (k !== 'crates') sel = k
  buildList(); buildTabs(); buildPane(); updateTag(); save()
}
function changedSomething() {
  const n = changedPaths().length
  $('changed').textContent = n ? `${n} setting${n > 1 ? 's' : ''} changed from the game` : 'Same as the game'
  $('copied').textContent = ''
  buildList(); markTabs(); save()
}

// ---------------- tabs ----------------
const TABS = ['Effect', 'Cost', 'Look', 'Visuals', 'Sound', 'Words', 'Icon']
function tabOf(path: string): string | null {
  const p = path.split('.')
  if (p[0] === 'stats') { if (p[1] === 'pickups') return null; if (p[1] !== 'powers') return 'Cost'; if (p[2] !== sel) return null; return COST_KEYS.includes(p[3]) ? 'Cost' : 'Effect' }
  if (p[1] !== sel) return null
  const f = p[2]
  if (f === 'icon') return 'Icon'
  if (f === 'sound') return 'Sound'
  if (f === 'visuals') return 'Visuals'
  if (COLORS.some(([c]) => c === f)) return 'Look'
  return 'Words'
}
function buildTabs() {
  const box = $('tabs'); box.innerHTML = ''; box.hidden = crates; $('resetOne').textContent = crates ? 'Reset crates' : 'Reset this power'
  for (const t of TABS) {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.t = t
    b.setAttribute('aria-selected', String(t === tab)); b.innerHTML = t
    b.addEventListener('click', () => { tab = t; buildTabs(); buildPane(); save() })
    box.appendChild(b)
  }
  markTabs()
}
function markTabs() {
  const hit = new Set(changedPaths().map(tabOf))
  document.querySelectorAll<HTMLElement>('#tabs button').forEach(b => { b.innerHTML = b.dataset.t! + (hit.has(b.dataset.t!) ? '<span class="dot">●</span>' : '') })
}

// ---------------- controls ----------------
const pane = () => $('pane')
const head = (t: string) => { const h = document.createElement('h3'); h.textContent = t; pane().appendChild(h) }
let uid = 0
/** A slider + number box for one number. */
function numRow(root: Root, p: string[], n: Num) {
  const v = get(ROOTS[root], p) as number, def = (get(DEF[root], p) as number | undefined) ?? v, id = 'n' + uid++
  const max = n.max ?? Math.max(n.int ? 3 : 1, Math.ceil(def * 3)), step = n.step ?? (n.int ? 1 : max >= 300 ? 5 : max >= 30 ? 1 : max >= 3 ? 0.1 : 0.01)
  const row = document.createElement('div'); row.className = 'row' + (isChanged(root, p) ? ' changed' : '')
  row.innerHTML = `<label for="${id}">${n.label}${n.help ? `<small>${n.help}</small>` : ''}</label><input type="number" id="${id}" min="0" step="${step}" value="${v}"><input type="range" aria-label="${esc(n.label)}" min="0" max="${max}" step="${step}" value="${v}">`
  const [box, rng] = row.querySelectorAll('input')
  const put = (x: number) => { if (!Number.isFinite(x)) return; if (n.int) x = Math.round(x); setPath(root, p, x); row.classList.toggle('changed', isChanged(root, p)); changedSomething(); afterChange() }
  rng.addEventListener('input', () => { box.value = rng.value; put(+rng.value) })
  box.addEventListener('change', () => { rng.value = box.value; put(+box.value) })
  pane().appendChild(row)
}
function textRow(k: PowerId, f: keyof PowerLook, label: string, help: string) {
  const v = POWERS[k][f] as string | undefined; if (v === undefined) return
  const id = 'w' + uid++, long = v.length > 34, p = [k, f as string]
  const row = document.createElement('div'); row.className = 'row wide' + (isChanged('look', p) ? ' changed' : '')
  row.innerHTML = `<label for="${id}">${label}${help ? `<small>${help}</small>` : ''}</label>` +
    (long ? `<textarea id="${id}" rows="2">${esc(v)}</textarea>` : `<input id="${id}" value="${esc(v)}"${f === 'key' ? ' maxlength="1" style="width:50px"' : ''}>`) + '<div class="fill"></div>'
  const inp = row.querySelector<HTMLInputElement | HTMLTextAreaElement>('#' + id)!, out = row.querySelector<HTMLElement>('.fill')!
  const show = () => { const t = inp.value; out.innerHTML = /\{\w+\}/.test(t) ? `Reads: <b>${fill(k, t).replace(/<(?!\/?b>)/g, '&lt;')}</b>` : '' }
  inp.addEventListener('input', () => { setPath('look', p, inp.value); row.classList.toggle('changed', isChanged('look', p)); show(); changedSomething() })
  show(); pane().appendChild(row)
}
function colorRow(k: PowerId, f: keyof PowerLook, label: string) {
  const v = POWERS[k][f] as string | undefined; if (v === undefined) return
  const id = 'c' + uid++, p = [k, f as string]
  const row = document.createElement('div'); row.className = 'row' + (isChanged('look', p) ? ' changed' : '')
  row.innerHTML = `<label for="${id}">${label}</label><input type="color" id="${id}" value="${v}">`
  const inp = row.querySelector('input')!
  inp.addEventListener('input', () => { setPath('look', p, inp.value); row.classList.toggle('changed', isChanged('look', p)); changedSomething() })
  pane().appendChild(row)
}
const note = (html: string) => { const d = document.createElement('p'); d.className = 'note'; d.innerHTML = html; pane().appendChild(d) }

/** What to refresh in the pane after a number changes (summaries that quote numbers). */
let afterChange = () => {}

function buildPane() {
  const box = pane(); box.innerHTML = ''; afterChange = () => {}
  if (crates) return cratePane()
  const k = sel, L = POWERS[k]
  if (tab === 'Effect') {
    head(L.name)
    const maps = mapLinks(c => c.standardPowers.includes(k), 'forces')
    note(maps ? `Issued on: ${maps}` : `Not issued on any map. Tick it on a map's Rules tab in the ${labLink('Map lab', 'maps')}.`)
    for (const n of EFFECT[k]) numRow('stats', ['powers', k, n.f], n)
    if (k === 'para') menRow()
  } else if (tab === 'Cost') costPane(k)
  else if (tab === 'Look') {
    head('Colours')
    for (const [f, label] of COLORS) colorRow(k, f, f === 'ring' && k === 'arty' ? 'Warning rings where shells land' : label)
    note('Sizes, speeds and the shapes themselves are on the Visuals tab.')
  } else if (tab === 'Visuals') visualsPane(k)
  else if (tab === 'Sound') soundPane(k)
  else if (tab === 'Words') {
    const names = Object.keys(STATS.powers[k]).filter(f => f !== 'kind').map(f => `{${f}}`).join(' ')
    note(`Write a number’s name in braces and the game fills it in, so the words stay right when the numbers change: ${names}`)
    for (const [f, label, help] of WORDS) textRow(k, f, label, help)
  } else iconPane(k)
}

const GROUP_NAMES: Record<string, string> = { ring: 'Ring', orbit: 'Drone flight', rotor: 'Rotor', cloud: 'Smoke cloud', fire: 'Flames', chute: 'Parachutes', warn: 'Warning ring' }
function machineName(k: PowerId) { return k === 'uav' ? 'The drone' : k === 'heli' ? 'The gunships' : 'The plane' }
/** Every picture-and-timing setting of a power, with a button to fire it on the test field. */
function visualsPane(k: PowerId) {
  const V = POWERS[k].visuals as any
  const fire = document.createElement('div'); fire.className = 'btns'; fire.innerHTML = '<button type="button" class="primary">Fire it</button><button type="button">Reset this power’s visuals</button>'
  const [go, reset] = fire.querySelectorAll('button')
  go.addEventListener('click', () => drop())
  reset.addEventListener('click', () => { setPath('look', [k, 'visuals'], clone(DEF.look[k].visuals)); changedSomething(); buildPane() })
  pane().appendChild(fire)
  note('Changes show the next time it’s fired. Nothing here touches damage or any rule.')
  for (const g of Object.keys(V)) {
    head(g === 'machine' ? machineName(k) : g === 'bob' ? 'Hover' : GROUP_NAMES[g] ?? g)
    if (typeof V[g] === 'number') { visualNum(k, [g]); continue }
    for (const f of Object.keys(V[g])) {
      if (f === 'parts') continue
      const path = [g, f]
      if (typeof V[g][f] === 'object') for (const f2 of Object.keys(V[g][f])) visualNum(k, [g, f, f2])
      else if (typeof V[g][f] === 'string') visualColor(k, path)
      else visualNum(k, path)
    }
    if (g === 'machine') partsEditor(k)
  }
}
function visualNum(k: PowerId, sub: string[]) {
  const info = VISUAL_FIELDS[sub.join('.')]; if (!info) return
  numRow('look', [k, 'visuals', ...sub], { f: sub.join('.'), label: info.label, help: info.help, max: info.max, step: info.step ?? (info.max >= 30 ? 1 : 0.1), int: false })
}
function visualColor(k: PowerId, sub: string[]) {
  const info = VISUAL_FIELDS[sub.join('.')]; if (!info) return
  const p = [k, 'visuals', ...sub], id = 'c' + uid++, v = get(POWERS, p) as string
  const row = document.createElement('div'); row.className = 'row' + (isChanged('look', p) ? ' changed' : '')
  row.innerHTML = `<label for="${id}">${info.label}</label><input type="color" id="${id}" value="${v}">`
  row.querySelector('input')!.addEventListener('input', e => { setPath('look', p, (e.target as HTMLInputElement).value); row.classList.toggle('changed', isChanged('look', p)); changedSomething() })
  pane().appendChild(row)
}
/** The machine's small drawing parts: each is an ellipse or a rectangle. */
function partsEditor(k: PowerId) {
  const p = [k, 'visuals', 'machine', 'parts'], parts = get(POWERS, p) as MachinePart[]
  const box = document.createElement('div'); box.className = 'row wide'
  const done = () => { box.classList.toggle('changed', isChanged('look', p)); changedSomething(); draw() }
  const draw = () => {
    box.innerHTML = '<label>Parts<small>Ellipse: x, y = centre, width and height are half-sizes. Rectangle: x, y = top-left corner. The nose points up; the machine scale is applied on top.</small></label>'
    parts.forEach((pt, i) => {
      const line = document.createElement('div'); line.className = 'btns'; line.style.margin = '3px 0'
      const num = (f: 'x' | 'y' | 'w' | 'h' | 'r') => { const n = document.createElement('input'); n.type = 'number'; n.step = '0.5'; n.style.width = '58px'; n.title = PART_FIELDS[f]; n.setAttribute('aria-label', `Part ${i + 1} ${PART_FIELDS[f]}`); n.value = String(pt[f] ?? 0); n.addEventListener('change', () => { if (Number.isFinite(+n.value)) { pt[f] = +n.value; done() } }); return n }
      const shape = document.createElement('select'); shape.setAttribute('aria-label', `Part ${i + 1} shape`); shape.innerHTML = '<option value="ellipse">Ellipse</option><option value="rect">Rectangle</option>'; shape.value = pt.s
      shape.addEventListener('change', () => { pt.s = shape.value as MachinePart['s']; done() })
      line.appendChild(shape); for (const f of ['x', 'y', 'w', 'h'] as const) line.appendChild(num(f)); if (pt.s === 'rect') line.appendChild(num('r'))
      const col = document.createElement('input'); col.type = 'text'; col.placeholder = 'own colour'; col.style.width = '86px'; col.value = pt.col ?? ''; col.setAttribute('aria-label', `Part ${i + 1} colour`)
      col.addEventListener('change', () => { if (col.value.trim()) pt.col = col.value.trim(); else delete pt.col; done() })
      line.appendChild(col)
      for (const f of ['line', 'top'] as const) { const l = document.createElement('label'); l.className = 'inl'; const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!pt[f]; c.addEventListener('change', () => { if (c.checked) pt[f] = true; else delete pt[f]; done() }); l.append(c, f === 'line' ? 'outline' : 'no shadow'); line.appendChild(l) }
      const del = document.createElement('button'); del.type = 'button'; del.textContent = '✕'; del.setAttribute('aria-label', `Remove part ${i + 1}`); del.addEventListener('click', () => { parts.splice(i, 1); done() }); line.appendChild(del)
      box.appendChild(line)
    })
    const add = document.createElement('button'); add.type = 'button'; add.textContent = '+ part'; add.addEventListener('click', () => { parts.push({ s: 'rect', x: -4, y: -4, w: 8, h: 8, r: 1 }); done() }); box.appendChild(add)
  }
  draw(); pane().appendChild(box)
}

function menRow() {
  head('Who jumps')
  const men = P('para').men as UnitKind[], kinds = Object.keys(STATS.units).filter(u => bodyOf(u) !== 'tank') as UnitKind[]
  const row = document.createElement('div'); row.className = 'row wide' + (isChanged('stats', ['powers', 'para', 'men']) ? ' changed' : '')
  const box = document.createElement('div'); box.className = 'men'; row.appendChild(box)
  const draw = () => {
    box.innerHTML = ''
    men.forEach((m, i) => {
      const s = document.createElement('select'); s.setAttribute('aria-label', `Man ${i + 1}`)
      s.innerHTML = kinds.map(u => `<option value="${u}"${u === m ? ' selected' : ''}>${STATS.units[u].name}</option>`).join('') + '<option value="">(remove)</option>'
      s.addEventListener('change', () => { if (s.value) men[i] = s.value as UnitKind; else men.splice(i, 1); done() })
      box.appendChild(s)
    })
    const add = document.createElement('button'); add.type = 'button'; add.textContent = '+ man'; add.disabled = men.length >= 10
    add.addEventListener('click', () => { men.push('rifle'); done() }); box.appendChild(add)
  }
  const done = () => { if (!men.length) men.push('rifle'); row.classList.toggle('changed', isChanged('stats', ['powers', 'para', 'men'])); draw(); changedSomething() }
  draw(); pane().appendChild(row)
  note('The first man lands on the mark; the rest land in a ring around him.')
}

function costPane(k: PowerId) {
  head(POWERS[k].name)
  const sum = document.createElement('div'); sum.className = 'summary'; pane().appendChild(sum)
  const say = () => {
    const p = P(k)
    sum.innerHTML = p.kind === 'timer'
      ? `In a mission: <b>free</b>, ready <b>${p.firstReady ? p.firstReady + ' s in' : 'from the start'}</b>, then again every <b>${p.cooldown} s</b>.`
      : `In a mission: costs <b>${p.cost} command points</b>; you start with ${STATS.commandPoints.start} and earn more as you fight.`
  }
  say(); afterChange = say
  const seg = document.createElement('div'); seg.className = 'row wide'; seg.innerHTML = '<label>Paid for with</label><div class="btns"></div>'
  for (const [kind, label] of [['timer', 'A recharge timer'], ['cp', 'Command points']] as const) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', String(P(k).kind === kind))
    b.addEventListener('click', () => {
      const p = P(k); if (p.kind === kind) return
      const d = DEF.stats.powers[k]
      p.kind = kind
      if (kind === 'cp') { delete p.cooldown; delete p.firstReady; p.cost = d.cost ?? 3 }
      else { delete p.cost; p.cooldown = d.cooldown ?? 45; p.firstReady = d.firstReady ?? 0 }
      // keep the keys in the game file's order: kind, timing or cost, then the effect
      const { kind: _k, cooldown, firstReady, cost, ...rest } = p
      for (const key of Object.keys(p)) delete p[key]
      Object.assign(p, { kind, ...(kind === 'timer' ? { cooldown, firstReady } : { cost }), ...rest })
      changedSomething(); buildPane()
    })
    seg.querySelector('.btns')!.appendChild(b)
  }
  pane().appendChild(seg)
  if (P(k).kind === 'timer') { numRow('stats', ['powers', k, 'cooldown'], { f: 'cooldown', label: 'Recharges in (s)' }); numRow('stats', ['powers', k, 'firstReady'], { f: 'firstReady', label: 'First ready after (s)', max: 120 }) }
  else numRow('stats', ['powers', k, 'cost'], { f: 'cost', label: 'Command points', int: true, max: 15 })
  head('Command points (all CP powers)')
  for (const n of CP_RULES) numRow('stats', ['commandPoints', n.f], n)
  head('Squad requests (a map marker asks for the power that fits)')
  for (const n of REQ_RULES) numRow('stats', ['requests', n.f], n)
}

function soundPane(k: PowerId) {
  head('When it’s called')
  const id = 's' + uid++, p = [k, 'sound']
  const row = document.createElement('div'); row.className = 'row' + (isChanged('look', p) ? ' changed' : '')
  row.innerHTML = `<label for="${id}">Sound</label><button type="button">Play</button><select id="${id}" style="grid-column:1/-1"><option value="">None</option>${Object.entries(SOUNDS).map(([s, S]) => `<option value="${s}"${s === POWERS[k].sound ? ' selected' : ''}>${esc(S.name)} (${esc(S.when)})</option>`).join('')}</select>`
  const s = row.querySelector('select')!
  s.addEventListener('change', () => { setPath('look', p, s.value); row.classList.toggle('changed', isChanged('look', p)); changedSomething(); if (s.value) { audioInit(); sfx(s.value) } })
  row.querySelector('button')!.addEventListener('click', () => { audioInit(); if (POWERS[k].sound) sfx(POWERS[k].sound) })
  pane().appendChild(row)
  if (OTHER_SOUNDS[k]) note(OTHER_SOUNDS[k])
  note('To change how a sound itself sounds, use the <a href="../sfx/" style="color:var(--khaki)">Sound lab</a>.')
}

function iconPane(k: PowerId) {
  const cur = POWERS[k].icon, game = DEF.look[k].icon as string
  head('Pick one')
  const list: [string, string][] = [['In the game now', game], ...ICON_GALLERY[k].filter(([, p]) => p !== game)]
  if (!list.some(([, p]) => p === cur)) list.push(['Custom', cur])
  const g = document.createElement('div'); g.className = 'gallery'
  for (const [name, path] of list) {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(path === cur)); b.innerHTML = `${svg(path, 32)}${esc(name)}`
    b.addEventListener('click', () => { setPath('look', [k, 'icon'], path); changedSomething(); buildPane() })
    g.appendChild(b)
  }
  pane().appendChild(g)

  head('On the game’s buttons')
  const ico = HUD.calls.iconSize, lbl = HUD.calls.label, word = (x: PowerId) => lbl === 'short' ? POWERS[x].short : lbl === 'full' ? POWERS[x].name : ''
  const btn = (x: PowerId, cls: string, sub: string, cd = false) => `<span class="cb pw ${cls}">${svg(POWERS[x].icon, ico)}${word(x) ? `<span style="font:600 11px var(--f-body);text-transform:uppercase">${esc(word(x))}</span>` : ''}<span class="sub${cd ? ' cd' : ''}">${sub}</span></span>`
  const readySub = P(k).kind === 'timer' ? '' : `${P(k).cost}CP`
  const states = document.createElement('div')
  states.innerHTML = `<div class="hudrow" style="--ico:${ico}px">${btn(k, '', readySub)}${btn(k, 'on', readySub)}${btn(k, 'dis', P(k).kind === 'timer' ? '24s' : readySub, P(k).kind === 'timer')}${btn(k, 'out', readySub)}</div>
    <div class="hudcap"><span>Ready</span><span>Armed</span><span>${P(k).kind === 'timer' ? 'Recharging' : 'Short of CP'}</span><span>Not taken</span></div>`
  pane().appendChild(states)
  head('Next to the other powers')
  const row = document.createElement('div')
  row.innerHTML = `<div class="hudrow" style="--ico:${ico}px">${IDS.map(x => btn(x, x === k ? 'on' : '', '')).join('')}</div>`
  pane().appendChild(row)

  head('Paste your own')
  const id = 'i' + uid++
  const prow = document.createElement('div'); prow.className = 'row wide' + (isChanged('look', [k, 'icon']) ? ' changed' : '')
  prow.innerHTML = `<label for="${id}">SVG path<small>One path on a 24×24 grid, drawn as a 2 px line</small></label><textarea id="${id}" class="mono" rows="3">${esc(cur)}</textarea>`
  const ta = prow.querySelector('textarea')!
  ta.addEventListener('change', () => { setPath('look', [k, 'icon'], ta.value.trim()); changedSomething(); buildPane() })
  pane().appendChild(prow)
}

// ---------------- the test field ----------------
const W = 640, H = 380
const TARGETS: { id: string; label: string; olive: UnitKind[]; bags?: boolean }[] = [
  { id: 'squad', label: 'Rifle squad', olive: ['rifle', 'rifle', 'rifle', 'rifle', 'rifle', 'rifle'] },
  { id: 'nest', label: 'Dug-in MG nest', olive: ['mg', 'mg', 'rifle', 'rifle'], bags: true },
  { id: 'tank', label: 'Tank', olive: ['tank'] },
  { id: 'bazookas', label: 'Bazooka team', olive: ['bazooka', 'bazooka'] },
  { id: 'crowd', label: 'Big crowd', olive: [...Array(12).fill('rifle'), 'mg', 'mg'] as UnitKind[] },
]
const OX = 450, OY = 190, KX = 170
function mission(): MissionDef {
  const t = TARGETS.find(x => x.id === target)!
  const obstacles: ObstacleSpec[] = t.bags ? [{ k: 'bags', x: OX - 34, y: OY - 60, w: 10, h: 120 }] : []
  return {
    id: 'powers-lab', number: 0, name: 'Powers lab', sub: '', biome: 'Desert', size: { w: W, h: H }, mapSeed: 5, obstacles, points: [],
    anchors: { rally: { x: KX, y: OY } }, terrain: { biome: 'desert', seed: 5, wadis: [], tracks: [], tape: { x: 0, y: 0, w: 0, h: 0, label: '' } },
    music: 'theme1', phoneCamera: { x: W / 2, y: H / 2 }, powers: IDS, standardPowers: IDS, medals: { speed: [0, 0], carnage: [0, 0, 0], thrift: [0, 0, 0] }, ribbons: [],
    briefing: { short: '', tip: '', intro: '', rules: [] },
    setup() {}, tick() {}, checkEnd: () => null, hud: () => [], endText: () => ({ title: '', text: '' }),
  }
}
/** Spots for n men in a block of columns `gap` apart, centred on (x, y). */
function block(n: number, x: number, y: number, gap: number, rows: number) {
  const cols = Math.ceil(n / rows)
  return Array.from({ length: n }, (_, i) => ({ x: x + (Math.floor(i / rows) - (cols - 1) / 2) * gap, y: y + ((i % rows) - (Math.min(rows, n) - 1) / 2) * gap }))
}

const cv = $('field') as HTMLCanvasElement
const rend = new Renderer(cv)
let sim: Sim, olive: Unit[] = [], khaki: Unit[] = []
let snap: { k: PowerId | 'crates'; t: number; hp: Map<Unit, number>; alive: number; landed: number } | null = null
function fresh() {
  sim = new Sim(mission(), { seed: (Math.random() * 1e9) | 0, events: true, noRifles: true, noAuto: true, powers: IDS }); sim.cp = 1e9
  const t = TARGETS.find(x => x.id === target)!
  const O = sim.makeSquad('olive', 'olive', 'Olive', 'X', block(t.olive.length, OX, OY, t.olive[0] === 'tank' ? 40 : 24, t.olive.length > 6 ? 4 : 3), t.olive, { ai: 'garrison' })
  olive = O.members
  khaki = []
  if (($('khaki') as HTMLInputElement).checked) {
    const K = sim.makeSquad('khaki', 'special', 'Rifles 1', 'R', block(4, KX, OY, 24, 2), ['rifle', 'rifle', 'rifle', 'rifle'])
    khaki = K.members
    if (($('hurt') as HTMLInputElement).checked) for (const u of khaki) u.hp = Math.round(u.maxHp * 0.4)
  }
  rend.setSim(sim); frameView()
  snap = null; $('readout').textContent = ''
}
function drop(at?: { x: number; y: number }, to?: { x: number; y: number }) {
  audioInit()
  const k = crates ? 'crates' : sel
  if (!at) { const who = (k === 'supply' || k === 'crates') && khaki.length ? khaki : olive, live = who.filter(u => u.alive); const c = live.length ? live : who; at = { x: c.reduce((a, u) => a + u.x, 0) / c.length, y: c.reduce((a, u) => a + u.y, 0) / c.length } }
  const hp = new Map<Unit, number>(); for (const u of sim.units) hp.set(u, u.hp)
  if (k === 'crates') { sim.cp = 0; dropPickup(sim, at.x, at.y) }
  else { sim.powerReadyAt[k] = 0; sim.cp = 1e9; sim.callPower(k, at, to) } // no cooldowns or costs in the lab
  snap = { k, t: sim.t, hp, alive: olive.filter(u => u.alive).length, landed: 0 }
}
function readout() {
  if (!snap) return
  const s = snap, parts: string[] = []
  let dmg = 0, healed = 0
  for (const [u, h] of s.hp) { if (u.side === 'olive') dmg += Math.max(0, h - Math.max(0, u.hp)); else healed += Math.max(0, u.hp - h) }
  const down = s.alive - olive.filter(u => u.alive).length
  if (down || dmg) parts.push(`${down} olive down, ${Math.round(dmg)} damage`)
  if (healed) parts.push(`${Math.round(healed)} health patched up`)
  if (s.k === 'uav') parts.push(`${olive.filter(u => u.alive && sim.visK.has(u)).length} olive marked`)
  if (s.k === 'para') { const n = sim.units.filter(u => u.alive && u.squad.role === 'para').length; if (n) parts.push(`${n} paras on the ground`) }
  if (s.k === 'crates' && sim.cp >= 1) parts.push(`${Math.floor(sim.cp)} command points`)
  if (!parts.length) parts.push(s.k === 'crates' ? 'Nobody has picked it up yet' : 'Nothing hit yet')
  $('readout').textContent = `${s.k === 'crates' ? 'Crate' : POWERS[s.k].name}: ${parts.join(' · ')} · ${Math.round(sim.t - s.t)} s ago`
}
function updateTag() { $('drop').textContent = crates ? 'Drop one on your men' : 'Drop on the targets'; $('tag').textContent = crates ? 'Click the field to leave a crate there' : sel === 'air' || sel === 'napalm' ? `Press the field and slide the way the ${sel === 'air' ? 'bomber' : 'plane'} flies (a click: from the south)` : `Click the field to drop ${POWERS[sel].name.toLowerCase()}` }

// targets and switches
for (const t of TARGETS) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = t.label; b.dataset.t = t.id; b.setAttribute('aria-pressed', String(t.id === target))
  b.addEventListener('click', () => { target = t.id; document.querySelectorAll<HTMLElement>('#targets button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.t === target))); fresh(); save() })
  $('targets').appendChild(b)
}
;['khaki', 'hurt'].forEach(id => $(id).addEventListener('change', fresh))
$('fog').addEventListener('change', () => { rend.reveal = !($('fog') as HTMLInputElement).checked })
$('fresh').addEventListener('click', fresh)
$('drop').addEventListener('click', () => drop())
$('every').addEventListener('input', () => { $('everyv').textContent = `${($('every') as HTMLInputElement).value} s` })
let speed = 1
$('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? 0.5 : 1; $('speed').textContent = speed === 0.5 ? '½x' : `${speed}x` })
let soundOn = true
$('sound').addEventListener('click', () => { soundOn = !soundOn; $('sound').textContent = soundOn ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(soundOn)) })
function sound(kind: string, x?: number, _y?: number, r?: number) { if (soundOn) sfx(kind, x == null ? 1 : 0.8, r) }
document.addEventListener('pointerdown', () => audioInit(), { once: true })
// press the field to drop there; for planes, slide the way they should fly first (like the game)
const toWorld = (e: PointerEvent) => { const r = cv.getBoundingClientRect(), v = rend.view; return { x: (e.clientX - r.left - v.ox) / v.sc, y: (e.clientY - r.top - v.oy) / v.sc } }
cv.addEventListener('pointerdown', e => { if (e.button > 0) return; try { cv.setPointerCapture(e.pointerId) } catch (_) { /* */ } const w = toWorld(e); if (crates) return drop(w); rend.aim = { k: sel, from: w, to: w } })
cv.addEventListener('pointermove', e => { if (rend.aim) rend.aim.to = toWorld(e) })
cv.addEventListener('pointerup', () => { const a = rend.aim; rend.aim = null; if (a) drop(a.from, a.to) })
cv.addEventListener('pointercancel', () => { rend.aim = null })
/** A little closer than the whole field, so the plastic men show as figures. */
function frameView() { rend.view.zoom = cv.clientWidth < 700 ? 1 : 1.35; rend.centerOn(W / 2 - 10, H / 2) }
new ResizeObserver(() => { rend.resize(); frameView() }).observe(cv)

let last = performance.now(), acc = 0, autoT = 0, roT = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (!document.hidden) {
    acc += dt * speed; let n = 0
    while (acc >= DT && n < 40) { sim.tick(DT); acc -= DT; n++ }
    if (n >= 40) acc = 0
    if (($('auto') as HTMLInputElement).checked) {
      autoT += dt * speed
      if (autoT >= +($('every') as HTMLInputElement).value) { autoT = 0; if (($('freshEach') as HTMLInputElement).checked) fresh(); drop() }
    } else autoT = 0
  }
  for (const ev of sim.drainEvents()) if (ev.e !== 'radio' && ev.e !== 'banner' && ev.e !== 'end') rend.apply(ev, sound)
  rend.step(dt); rend.render({ squads: [], all: false }, rend.aim ? sel : null)
  roT -= dt; if (roT <= 0) { roT = 0.25; readout() }
  requestAnimationFrame(frame)
}

// ---------------- copy / reset ----------------
wireSend('powers', 'Powers lab', () => { const d = diff(); return [...keyEdits('src/data/stats.ts', 'STATS', d.stats), ...keyEdits('src/data/powers.ts', 'POWERS', d.look)] })
$('copy').addEventListener('click', async () => {
  const d = diff(), n = Object.keys(d.stats).length + Object.keys(d.look).length
  const text = n ? 'Powers lab (changes from the game):\n' + JSON.stringify(d, null, 2) : 'Powers lab: no changes.'
  await copySettings(text)
})
function resetPower(k: PowerId) {
  const p = STATS.powers[k] as any; for (const key of Object.keys(p)) delete p[key]; Object.assign(p, clone(DEF.stats.powers[k]))
  const l = POWERS[k] as any; for (const key of Object.keys(l)) delete l[key]; Object.assign(l, clone(DEF.look[k]))
}
$('resetOne').addEventListener('click', () => { if (crates) Object.assign(STATS.pickups, clone(DEF.stats.pickups)); else resetPower(sel); changedSomething(); buildPane() })
$('reset').addEventListener('click', () => {
  for (const k of IDS) resetPower(k)
  Object.assign(STATS.commandPoints, clone(DEF.stats.commandPoints)); Object.assign(STATS.requests, clone(DEF.stats.requests)); Object.assign(STATS.pickups, clone(DEF.stats.pickups))
  changedSomething(); buildPane()
})

buildTabs(); buildPane(); updateTag(); changedSomething(); fresh()
onLabOpen(([k]) => { if (IDS.includes(k as PowerId) || k === 'crates') pickEntry(k as PowerId | 'crates') })
;(window as any).__powers = { get sim() { return sim }, STATS, POWERS, diff }
requestAnimationFrame(frame)
guardSliders()
