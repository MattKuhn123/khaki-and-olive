// The terrain lab: every look setting in src/data/biomes.ts, one ground at a time, as colours, sliders
// and switches. The map on the right is a real game map drawn by the game's own renderer, painted in
// the ground being tuned. Send to game or Copy settings.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { BIOMES, biomeDefaults, DEFAULT_TIME, TIMES, type BiomeLook, type TimeOfDay } from './data/biomes'
import { MAPS, type CustomMap } from './data/maps'
import { customMission } from './missions/custom'
import { Renderer } from './render/renderer'
import { Sim } from './sim/sim'
import { mountLabNav } from './ui/lab-nav'
import { labOpen, mapLinks, onLabOpen } from './ui/lab-link'
import { wireSend, type Edit, copySettings } from './ui/lab-send'
mountLabNav('terrain')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-terrainlab'
type Id = keyof typeof BIOMES
const IDS = Object.keys(BIOMES) as Id[]
/** The looks as the game has them (this file's starting point), to mark and send only what changed. */
const DEF = biomeDefaults()

type Ctl =
  | { kind: 'head'; label: string; open?: boolean }
  | { kind: 'bool'; path: string; label: string; help?: string }
  | { kind: 'range'; path: string; label: string; min: number; max: number; step: number; help?: string }
  | { kind: 'enum'; path: string; label: string; options: [string, string][]; help?: string }
  | { kind: 'color'; path: string; label: string; help?: string }
  | { kind: 'text'; path: string; label: string; help?: string }

const CTLS: Ctl[] = [
  { kind: 'head', label: 'Name and weather' },
  { kind: 'text', path: 'name', label: 'Name', help: 'How the map lab and Skirmish call this ground' },
  { kind: 'bool', path: 'snowfall', label: 'Falling snow', help: 'Looks only: it never slows anyone' },
  { kind: 'head', label: 'Bare ground', open: true },
  { kind: 'color', path: 'ground.base', label: 'Ground colour' },
  { kind: 'range', path: 'ground.patches', label: 'Patches', min: 0, max: 200, step: 1, help: 'Soft light and dark blotches' },
  { kind: 'range', path: 'ground.patchSize', label: 'Patch size', min: 0, max: 500, step: 5 },
  { kind: 'range', path: 'ground.patchLightShare', label: 'Light patches', min: 0, max: 1, step: 0.05, help: 'Share of patches that are light' },
  { kind: 'color', path: 'ground.patchLight', label: 'Light patch' },
  { kind: 'color', path: 'ground.patchDark', label: 'Dark patch' },
  { kind: 'enum', path: 'ground.marks', label: 'Little strokes', options: [['curve', 'Ripples'], ['reed', 'Stalks'], ['none', 'None']], help: 'Wind ripples, grass stalks, or none' },
  { kind: 'range', path: 'ground.markCount', label: 'How many', min: 0, max: 3000, step: 10 },
  { kind: 'range', path: 'ground.markLength', label: 'Length', min: 1, max: 60, step: 1 },
  { kind: 'range', path: 'ground.markSpread', label: 'Length varies by', min: 0, max: 60, step: 1 },
  { kind: 'range', path: 'ground.markCurl', label: 'Curl / lean', min: -10, max: 10, step: 0.5 },
  { kind: 'range', path: 'ground.markWidth', label: 'Thickness', min: 0.3, max: 4, step: 0.1 },
  { kind: 'color', path: 'ground.markColor', label: 'Stroke colour' },
  { kind: 'range', path: 'ground.specks', label: 'Specks', min: 0, max: 30000, step: 500, help: 'Grit dusted over everything' },
  { kind: 'color', path: 'ground.speckDark', label: 'Dark specks' },
  { kind: 'color', path: 'ground.speckLight', label: 'Light specks' },
  { kind: 'head', label: 'Rocks and bushes' },
  { kind: 'color', path: 'rocks.color', label: 'Rock' },
  { kind: 'bool', path: 'rocks.cap', label: 'Cap on rocks', help: 'Snow (or moss) on top' },
  { kind: 'color', path: 'rocks.capColor', label: 'Cap colour' },
  { kind: 'enum', path: 'scrub.style', label: 'Bushes', options: [['bush', 'Round bushes'], ['pine', 'Pine clumps']] },
  { kind: 'color', path: 'scrub.dark', label: 'Leaves' },
  { kind: 'color', path: 'scrub.light', label: 'Highlight', help: 'Lit tops (snow on pines)' },
  { kind: 'color', path: 'scrub.shadow', label: 'Shadow' },
  { kind: 'bool', path: 'scrub.reeds', label: 'Reeds poking out' },
  { kind: 'color', path: 'scrub.reedColor', label: 'Reed colour' },
  { kind: 'head', label: 'Buildings' },
  { kind: 'color', path: 'buildings.openWall', label: 'Open house walls', help: 'Houses men can go into' },
  { kind: 'color', path: 'buildings.openFloor', label: 'Open house floor' },
  { kind: 'enum', path: 'buildings.solid', label: 'Solid houses', options: [['roof', 'Tiled roofs'], ['yard', 'Walled yards']] },
  { kind: 'color', path: 'buildings.roofs.0', label: 'Roof 1' },
  { kind: 'color', path: 'buildings.roofs.1', label: 'Roof 2' },
  { kind: 'color', path: 'buildings.roofs.2', label: 'Roof 3' },
  { kind: 'color', path: 'buildings.roofs.3', label: 'Roof 4' },
  { kind: 'color', path: 'buildings.yardWall', label: 'Yard wall' },
  { kind: 'color', path: 'buildings.yardFloor', label: 'Yard floor' },
  { kind: 'head', label: 'Water, marsh, paving' },
  { kind: 'color', path: 'water.body', label: 'Water' },
  { kind: 'color', path: 'water.edge', label: 'Water bank' },
  { kind: 'color', path: 'water.ripple', label: 'Ripples' },
  { kind: 'color', path: 'marsh.fill', label: 'Marsh' },
  { kind: 'color', path: 'marsh.pools', label: 'Marsh pools' },
  { kind: 'color', path: 'marsh.reeds', label: 'Marsh reeds' },
  { kind: 'color', path: 'paved.fill', label: 'Paving' },
  { kind: 'color', path: 'wash.outer', label: 'Dry wash edge' },
  { kind: 'color', path: 'wash.inner', label: 'Dry wash bed' },
  { kind: 'head', label: 'Roads and ravines' },
  { kind: 'enum', path: 'road.style', label: 'Roads', options: [['dirt', 'Dirt'], ['street', 'Street'], ['packed', 'Packed snow'], ['causeway', 'Causeway'], ['cobbles', 'Cobbles']] },
  { kind: 'color', path: 'road.surface', label: 'Road' },
  { kind: 'color', path: 'road.edge', label: 'Road edge' },
  { kind: 'color', path: 'road.mark', label: 'Road line / rut' },
  { kind: 'color', path: 'road.trackSurface', label: 'Track' },
  { kind: 'color', path: 'road.trackEdge', label: 'Track edge' },
  { kind: 'color', path: 'ravine.rim', label: 'Ravine rim' },
  { kind: 'color', path: 'ravine.wall', label: 'Ravine wall' },
  { kind: 'color', path: 'ravine.floor', label: 'Ravine floor' },
  { kind: 'color', path: 'ravine.stream', label: 'Ravine stream' },
  { kind: 'head', label: 'Cliffs' },
  { kind: 'enum', path: 'cliff.touch', label: 'Extra touch', options: [['sand', 'Drifted sand'], ['snow', 'Snow'], ['moss', 'Moss'], ['brick', 'Broken brick'], ['none', 'None']] },
  { kind: 'color', path: 'cliff.lip', label: 'Lip' },
  { kind: 'color', path: 'cliff.ledge', label: 'Ledges' },
  { kind: 'color', path: 'cliff.face', label: 'Rock face' },
  { kind: 'color', path: 'cliff.crack', label: 'Cracks' },
  { kind: 'color', path: 'cliff.boulder', label: 'Boulders' },
  { kind: 'color', path: 'cliff.shadow', label: 'Shadow' },
  { kind: 'head', label: 'Fords and bridges' },
  { kind: 'color', path: 'crossing.ford', label: 'Ford' },
  { kind: 'color', path: 'crossing.fordStones', label: 'Ford stones' },
  { kind: 'color', path: 'crossing.deck', label: 'Bridge deck' },
  { kind: 'color', path: 'crossing.planks', label: 'Bridge planks' },
  { kind: 'color', path: 'crossing.rails', label: 'Bridge rails' },
  { kind: 'head', label: 'Wire and tank traps' },
  { kind: 'color', path: 'wire.posts', label: 'Wire posts' },
  { kind: 'color', path: 'wire.wire', label: 'Wire' },
  { kind: 'color', path: 'traps.steel', label: 'Trap steel' },
  { kind: 'color', path: 'traps.shine', label: 'Trap shine' },
  { kind: 'head', label: 'Command post' },
  { kind: 'color', path: 'camp.tape', label: 'Tape line' },
  { kind: 'color', path: 'camp.label', label: 'Tape words' },
  { kind: 'bool', path: 'camp.trucks', label: 'Parked trucks' },
  // the same light settings for each time of day (src/render/light.ts paints them)
  ...(Object.keys(TIMES) as TimeOfDay[]).flatMap((t): Ctl[] => [
    { kind: 'head', label: `Light: ${TIMES[t].toLowerCase()}` },
    ...[0, 1, 2, 3].map((i): Ctl => ({ kind: 'color', path: `light.${t}.ramp.${i}`, label: `Ground ${i + 1}`, ...(i ? {} : { help: 'The bare ground in four bands, low to high' }) })),
    { kind: 'color', path: `light.${t}.edge`, label: 'Band edge, shade side' },
    { kind: 'color', path: `light.${t}.lit`, label: 'Band edge, sunny side' },
    { kind: 'color', path: `light.${t}.shadow`, label: 'Shadows' },
    { kind: 'range', path: `light.${t}.shadowLength`, label: 'Shadow length', min: 0, max: 2, step: 0.05 },
    { kind: 'color', path: `light.${t}.warm`, label: 'Light, top left' },
    { kind: 'color', path: `light.${t}.cool`, label: 'Shade, bottom right' },
    { kind: 'color', path: `light.${t}.unseen`, label: 'Out of sight', help: 'Over ground none of your men can see (this map shows everything)' },
    { kind: 'color', path: `light.${t}.tint`, label: 'Tint', help: 'On rocks, water, roofs and the rest; white leaves them alone' },
    { kind: 'color', path: `light.${t}.road`, label: 'Road' },
    { kind: 'color', path: `light.${t}.water`, label: 'Water' },
    { kind: 'range', path: `light.${t}.men`, label: 'Brighten the men', min: 1, max: 2, step: 0.05, help: 'Lifts both sides off dark ground' },
  ]),
]

// ---------------- settings: get, set, diff ----------------
function get(o: any, path: string): any { return path.split('.').reduce((a, k) => a?.[k], o) }
function put(o: any, path: string, v: any) { const p = path.split('.'), last = p.pop()!; p.reduce((a, k) => a[k], o)[last] = v }
// the lab edits the game's own BIOMES in place, so the renderer draws the changes as they're made
try {
  const saved = JSON.parse(localStorage.getItem(SAVE) || 'null')
  if (saved) for (const id of IDS) for (const [path, v] of Object.entries(saved[id] || {})) if (get(DEF[id], path) !== undefined && typeof get(DEF[id], path) === typeof v) put(BIOMES[id], path, v)
} catch (_) { /* */ }
const paths = CTLS.filter(c => c.kind !== 'head').map(c => (c as { path: string }).path)
const isChanged = (id: Id, path: string) => get(BIOMES[id], path) !== get(DEF[id], path)
function diff(): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {}
  for (const id of IDS) for (const p of paths) if (isChanged(id, p)) (out[id] ||= {})[p] = get(BIOMES[id], p)
  return out
}

// ---------------- colours with see-through ----------------
const hex6 = (c: string) => c.slice(0, 7)
const alphaOf = (c: string) => (c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1)
const withAlpha = (c6: string, a: number) => (a >= 0.999 ? c6 : c6 + Math.round(a * 255).toString(16).padStart(2, '0'))

// ---------------- the controls ----------------
let tab: Id = (localStorage.getItem(SAVE + '-tab') as Id) || 'desert'
if (!IDS.includes(tab)) tab = 'desert'
{ const [id] = labOpen(); if (IDS.includes(id as Id)) tab = id as Id }
function buildTabs() {
  $('tabs').innerHTML = IDS.map(id => `<button type="button" data-id="${id}" aria-pressed="${id === tab}">${BIOMES[id].name}${Object.keys(diff()[id] || {}).length ? ' •' : ''}</button>`).join('')
  $('tabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.id as Id; localStorage.setItem(SAVE + '-tab', tab); buildTabs(); build(); pickMap(); rebuild() }))
}
const openHeads = new Set<string>(CTLS.filter(c => c.kind === 'head' && c.open).map(c => c.label))
function build() {
  const box = $('ctls'); box.innerHTML = ''
  const L = BIOMES[tab], maps = mapLinks(c => c.biome === tab, 'ground')
  $('used').innerHTML = maps ? `Maps on this ground: ${maps}` : 'No map on this ground yet.'
  let sec: HTMLElement = box
  for (const c of CTLS) {
    if (c.kind === 'head') {
      const d = document.createElement('details'); d.open = openHeads.has(c.label)
      d.addEventListener('toggle', () => { if (d.open) openHeads.add(c.label); else openHeads.delete(c.label) })
      d.innerHTML = `<summary>${c.label}</summary>`; box.appendChild(d); sec = d; continue
    }
    const row = document.createElement('div'); row.className = 'row'; row.dataset.path = c.path
    const id = 'c-' + c.path.replace(/\./g, '-')
    row.innerHTML = `<label for="${id}">${c.label}${c.help ? `<small>${c.help}</small>` : ''}</label>`
    const v = get(L, c.path)
    if (c.kind === 'bool') {
      const i = document.createElement('input'); i.type = 'checkbox'; i.id = id; i.checked = !!v
      i.addEventListener('change', () => { put(BIOMES[tab], c.path, i.checked); changed(c.path) }); row.appendChild(i)
    } else if (c.kind === 'range') {
      const w = document.createElement('span'); w.className = 'rng'
      w.innerHTML = `<input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}"><output>${v}</output>`
      const i = w.querySelector('input')!, o = w.querySelector('output')!
      i.addEventListener('input', () => { put(BIOMES[tab], c.path, +i.value); o.textContent = i.value; changed(c.path) }); row.appendChild(w)
    } else if (c.kind === 'color') {
      // a colour and how solid it is (see-through colours are #rrggbbaa)
      const w = document.createElement('span'); w.className = 'col'
      const a = Math.round(alphaOf(v) * 100)
      w.innerHTML = `<input type="color" id="${id}" value="${hex6(v)}"><input type="range" min="0" max="100" step="1" value="${a}" aria-label="${c.label}: how solid"><output>${a}%</output>`
      const [ci, ai] = w.querySelectorAll('input'), o = w.querySelector('output')!
      const set = () => { put(BIOMES[tab], c.path, withAlpha(ci.value, +ai.value / 100)); o.textContent = ai.value + '%'; changed(c.path) }
      ci.addEventListener('input', set); ai.addEventListener('input', set); row.appendChild(w)
    } else if (c.kind === 'text') {
      const i = document.createElement('input'); i.type = 'text'; i.id = id; i.value = v; i.maxLength = 18
      i.addEventListener('input', () => { put(BIOMES[tab], c.path, i.value); changed(c.path) }); row.appendChild(i)
    } else {
      const w = document.createElement('span'); w.className = 'seg'; w.id = id; w.setAttribute('role', 'group'); w.setAttribute('aria-label', c.label)
      for (const [val, lab] of c.options) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = lab; b.dataset.v = val
        b.setAttribute('aria-pressed', String(v === val))
        b.addEventListener('click', () => { put(BIOMES[tab], c.path, val); w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); changed(c.path) })
        w.appendChild(b)
      }
      row.appendChild(w)
    }
    sec.appendChild(row)
  }
  marks()
}
function marks() { document.querySelectorAll<HTMLElement>('.row').forEach(r => r.classList.toggle('changed', isChanged(tab, r.dataset.path!))) }
/** Pieces drawn live every frame: no repaint of the ground needed. */
const LIVE = /^(wire|traps)\.|^crossing\.(deck|rails)$/
let pending = 0, tabMarked = false
function changed(path: string) {
  marks(); $('copied').textContent = ''
  const any = Object.keys(diff()[tab] || {}).length > 0
  if (any !== tabMarked) { tabMarked = any; buildTabs() }
  if (!LIVE.test(path)) { clearTimeout(pending); $('busy').hidden = false; pending = window.setTimeout(() => { rend.repaintGround(); $('busy').hidden = true }, 150) }
  try { localStorage.setItem(SAVE, JSON.stringify(diff())) } catch (_) { /* */ }
}

// ---------------- the map ----------------
const cv = $('field') as HTMLCanvasElement
const rend = new Renderer(cv)
rend.hud = false; rend.reveal = true
let sim: Sim
let mapId = ''
const sel = $('map') as HTMLSelectElement
/** The game's maps, this ground's first. */
function pickMap() {
  const list = [...MAPS.custom].sort((a, b) => Number(b.biome === tab) - Number(a.biome === tab))
  if (!list.some(m => m.id === mapId) || (mapId && MAPS.custom.find(m => m.id === mapId)!.biome !== tab && list[0].biome === tab)) mapId = list[0].id
  sel.innerHTML = list.map(m => `<option value="${m.id}" ${m.id === mapId ? 'selected' : ''}>${m.name}${m.biome === tab ? '' : ` (${BIOMES[m.biome as Id]?.name ?? m.biome} map)`}</option>`).join('')
}
// the light to look at: each time of day, or none (what a player with Lighting off sees)
let time = (localStorage.getItem(SAVE + '-time') || DEFAULT_TIME) as TimeOfDay | 'off'
const timeSel = $('time') as HTMLSelectElement
timeSel.innerHTML = [...Object.entries(TIMES), ['off', 'No light (Lighting off)']].map(([v, l]) => `<option value="${v}" ${v === time ? 'selected' : ''}>${l}</option>`).join('')
timeSel.addEventListener('change', () => { time = timeSel.value as typeof time; localStorage.setItem(SAVE + '-time', time); rebuild() })
sel.addEventListener('change', () => { mapId = sel.value; rebuild() })
function rebuild() {
  const src = MAPS.custom.find(m => m.id === mapId)!
  const copy: CustomMap = { ...src, biome: tab, ...(time === 'off' ? {} : { time }) }
  sim = new Sim(customMission(copy.id, () => [copy]), { seed: 7, events: false })
  rend.view.init = false; rend.lighting = time === 'off' ? 'off' : 'full'
  rend.setSim(sim)
}

// drag to move, wheel to zoom (as in the map lab)
let pan: { sx: number; sy: number; cx: number; cy: number } | null = null
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pan = { sx: e.clientX, sy: e.clientY, cx: rend.view.camX, cy: rend.view.camY }; cv.style.cursor = 'grabbing' })
cv.addEventListener('pointermove', e => { if (!pan) return; const v = rend.view; v.camX = pan.cx - (e.clientX - pan.sx) / v.sc; v.camY = pan.cy - (e.clientY - pan.sy) / v.sc; rend.updateView() })
const up = () => { pan = null; cv.style.cursor = '' }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); rend.zoomAt(rend.view.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top) }, { passive: false })
$('whole').addEventListener('click', () => { rend.view.zoom = 1; rend.updateView() })
$('close').addEventListener('click', () => { const v = rend.view; rend.zoomAt(rend.maxZoom, v.cw / 2, v.ch / 2) })
window.addEventListener('resize', () => rend.resize())

let last = performance.now()
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  rend.step(dt); rend.render({ squads: [], all: false }, null)
  requestAnimationFrame(frame)
}

// ---------------- send / copy / reset ----------------
function edits(): Edit[] {
  return Object.entries(diff()).flatMap(([id, keys]) => Object.entries(keys).map(([p, value]) =>
    ({ file: 'src/data/biomes.ts', path: ['BIOMES', id, ...p.split('.').map(k => (/^\d+$/.test(k) ? +k : k))], value })))
}
wireSend('terrain', 'Terrain lab', edits)
$('copy').addEventListener('click', async () => {
  const d = diff(), text = Object.keys(d).length ? 'Terrain lab (changes from the game):\n' + JSON.stringify(d, null, 2) : 'Terrain lab: no changes.'
  await copySettings(text)
})
$('reset').addEventListener('click', () => {
  for (const p of paths) put(BIOMES[tab], p, get(DEF[tab], p))
  tabMarked = false; buildTabs(); build(); changed('ground.base')
})

buildTabs(); build(); pickMap(); rebuild(); tabMarked = Object.keys(diff()[tab] || {}).length > 0
onLabOpen(([id]) => { if (IDS.includes(id as Id)) { tab = id as Id; buildTabs(); build(); pickMap(); rebuild() } })
requestAnimationFrame(frame)
;(window as any).__terrain = { BIOMES, diff, edits, get tab() { return tab } }
