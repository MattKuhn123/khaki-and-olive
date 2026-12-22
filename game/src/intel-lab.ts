// The Intel lab: every file in src/data/intel.ts as a spinning blueprint with its code name, tag line,
// the survey notes and its parts as numbers. Send to game writes the changes into intel.ts;
// Copy settings copies them out (README, Copy settings). Uses the game's own viewer (src/render/blueprint.ts).
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { INTELS, type Intel, type Part } from './data/intel'
import { mountBlueprint, partsToSegments } from './render/blueprint'
import { mountLabNav } from './ui/lab-nav'
import { labLink, labOpen, mapLinks, onLabOpen } from './ui/lab-link'
import { smallEdits, wireSend, copySettings } from './ui/lab-send'
mountLabNav('intel')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-intellab', FILE = 'src/data/intel.ts'
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const was: Record<string, Intel> = clone(INTELS)
let now: Record<string, Intel> = clone(INTELS)
try { const saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (saved && typeof saved === 'object') now = saved } catch (_) { /* */ }
let sel = labOpen().find(id => now[id]) ?? Object.keys(now)[0] ?? ''
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(now)) } catch (_) { /* */ } }
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const isChanged = (id: string) => !same(now[id], was[id])

/** The numbers each kind of part has, in order. */
const FIELDS: Record<Part['k'], string[]> = {
  box: ['x', 'y', 'z', 'w', 'h', 'd'], cyl: ['x', 'y', 'z', 'r', 'h', 'r2'], sphere: ['x', 'y', 'z', 'r'], ring: ['x', 'y', 'z', 'r', 't'],
}
const NEW: Record<Part['k'], Part> = {
  box: { k: 'box', x: 0, y: 0, z: 0, w: 20, h: 20, d: 20 }, cyl: { k: 'cyl', x: 0, y: 0, z: 0, r: 10, h: 30 },
  sphere: { k: 'sphere', x: 0, y: 0, z: 0, r: 12 }, ring: { k: 'ring', x: 0, y: 0, z: 0, r: 12, t: 2 },
}

const view = mountBlueprint($('cv') as HTMLCanvasElement, [])
const cur = () => now[sel]
function refreshView() { view.setSegs(cur() ? partsToSegments(cur().parts) : []) }

function buildFiles() {
  $('files').innerHTML = Object.entries(now).map(([id, f]) => `<button type="button" data-id="${id}" class="${id === sel ? 'on' : ''}"><span>${esc(f.name)}${isChanged(id) ? ' <i>●</i>' : ''}</span><small>${esc(id)}</small></button>`).join('')
  $('files').querySelectorAll<HTMLElement>('button').forEach(b => b.addEventListener('click', () => { sel = b.dataset.id!; build() }))
}
function buildParts() {
  const f = cur(); if (!f) { $('partList').innerHTML = ''; return }
  $('partList').innerHTML = f.parts.map((p, i) => {
    const old = was[sel]?.parts[i], ch = !same(p, old)
    const nums = FIELDS[p.k].map(k => `<label>${k}<input type="number" step="1" data-i="${i}" data-k="${k}" value="${(p as any)[k] ?? ''}"></label>`).join('')
    const axis = p.k === 'cyl' || p.k === 'ring' ? `<label>axis<select data-i="${i}" data-axis>${['y', 'x', 'z'].map(a => `<option ${((p as any).axis ?? 'y') === a ? 'selected' : ''}>${a}</option>`).join('')}</select></label>` : ''
    return `<div class="p${ch ? ' changed' : ''}"><header><b>${p.k}</b><span><button type="button" data-dup="${i}">Copy</button> <button type="button" data-del="${i}">Remove</button></span></header><div class="nums">${nums}${axis}</div></div>`
  }).join('')
  $('partList').querySelectorAll<HTMLInputElement>('input[data-k]').forEach(el => el.addEventListener('input', () => {
    const p = f.parts[+el.dataset.i!] as any, k = el.dataset.k!
    if (el.value.trim() === '' && k === 'r2') delete p[k]; else if (el.value.trim() !== '' && Number.isFinite(+el.value)) p[k] = +el.value
    changedNow(false)
  }))
  $('partList').querySelectorAll<HTMLSelectElement>('select[data-axis]').forEach(el => el.addEventListener('change', () => { const p = f.parts[+el.dataset.i!] as any; if (el.value === 'y') delete p.axis; else p.axis = el.value; changedNow(false) }))
  $('partList').querySelectorAll<HTMLElement>('[data-del]').forEach(b => b.addEventListener('click', () => { f.parts.splice(+b.dataset.del!, 1); changedNow(true) }))
  $('partList').querySelectorAll<HTMLElement>('[data-dup]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dup!; f.parts.splice(i + 1, 0, clone(f.parts[i])); changedNow(true) }))
}
function buildText() {
  const f = cur(), on = !!f, maps = mapLinks(c => c.intel === sel, 'story')
  $('used').innerHTML = !on ? '' : maps ? `Found on: ${maps}` : `Not on any map yet. Pick it on a map's Story tab in the ${labLink('Map lab', 'maps')}.`
  for (const [k, id] of [['name', 'name'], ['tag', 'tag'], ['guess', 'guess']] as const) { const el = $(id) as HTMLInputElement; el.disabled = !on; if (document.activeElement !== el) el.value = f ? (f as any)[k] : '' }
}
function build() { buildFiles(); buildParts(); buildText(); refreshView() }
/** After a number or word changes: save, redraw the blueprint, and rebuild the lists only when asked (so typing keeps its place). */
function changedNow(rebuild: boolean) { save(); refreshView(); if (rebuild) build(); else buildFiles() }

for (const k of ['name', 'tag', 'guess'] as const) $(k).addEventListener('input', () => { if (cur()) { cur()[k] = ($(k) as HTMLInputElement).value; changedNow(false) } })
$('addPart').addEventListener('click', () => { if (cur()) { cur().parts.push(clone(NEW[($('addKind') as HTMLSelectElement).value as Part['k']])); changedNow(true) } })
$('viewReset').addEventListener('click', () => view.reset())
$('newFile').addEventListener('click', () => {
  const name = (prompt('A short id for the new file, like "teapot" (letters only):') || '').trim().replace(/[^A-Za-z]/g, '')
  if (!name || now[name]) return
  now[name] = { name: 'OBJECT NEW', tag: 'FOUND: SOMEWHERE', guess: 'Write the survey team\'s notes: what they measured and what they make of it, in a few serious, punchy sentences.', parts: [clone(NEW.cyl)] }
  sel = name; changedNow(true)
})
$('delFile').addEventListener('click', () => {
  if (!cur() || !confirm(`Delete ${cur().name}? Maps that use it lose their intel.`)) return
  delete now[sel]; sel = Object.keys(now)[0] ?? ''; changedNow(true)
})

// ---------------- send / copy / reset ----------------
const edits = () => smallEdits(FILE, ['INTELS'], now, was)
wireSend('intel', 'Intel lab', edits)
$('copy').addEventListener('click', async () => {
  const e = edits(), text = e.length ? 'Intel lab (changes from the game, INTELS in src/data/intel.ts):\n' + JSON.stringify(e.map(x => ({ path: x.path.slice(1), value: x.value })), null, 1) : 'Intel lab: no changes.'
  await copySettings(text)
})
$('reset').addEventListener('click', () => { now = clone(was); sel = Object.keys(now)[0] ?? ''; save(); build() })

build()
onLabOpen(([id]) => { if (now[id]) { sel = id; build() } })
;(window as any).__intel = { get now() { return now }, edits }
