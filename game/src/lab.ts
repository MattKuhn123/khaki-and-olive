// The figure lab: tune how the toy soldiers look with sliders. It draws with the game's own
// figure code (render/figures.ts) and the game's own renderer, and every slider edits the
// same LOOK object (data/look.ts) the game reads, so what you see here is what ships.
import { LOOK, type Hat, type Pack, type Shared, type TeamColors } from './data/look'
import { guardSliders } from './lab-touch'
import type { UnitKind } from './data/stats'
import type { MissionDef } from './missions/types'
import { Renderer } from './render/renderer'
import * as F from './render/figures'
import type { FigKind, Grime, Pal } from './render/figures'
import { DT, Sim } from './sim/sim'

const $ = (id: string) => document.getElementById(id)!
const DEFAULT = JSON.parse(JSON.stringify(LOOK)) as typeof LOOK

// ---------------- settings: load saved tinkering, apply, save ----------------
const STORE = 'kao-lab-look'
type Obj = Record<string, any>
// copy saved values onto LOOK, keeping each setting's type; a kit's 'own' list is replaced whole
function merge(dst: Obj, src: Obj, def: Obj) {
  for (const k in def) {
    const v = src?.[k]; if (v == null) continue
    if (k === 'own') { dst.own = {}; for (const o in v) if (typeof (LOOK as Obj)[o] === 'number') dst.own[o] = Number(v[o]) }
    else if (typeof def[k] === 'object') merge(dst[k], v, def[k])
    else dst[k] = typeof def[k] === 'number' ? Number(v) : typeof def[k] === 'boolean' ? !!v : String(v)
  }
}
const assign = (src: Obj) => merge(LOOK as Obj, src, DEFAULT as Obj)
try { const s = localStorage.getItem(STORE); if (s) assign(JSON.parse(s)) } catch (_) { /* private mode: start from the game's look */ }
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(LOOK)) } catch (_) { /* */ } }
const getP = (o: Obj, path: string[]): any => path.reduce((a, k) => a?.[k], o)
const setP = (o: Obj, path: string[], v: unknown) => { const last = path[path.length - 1]; getP(o, path.slice(0, -1))[last] = v }

// ---------------- controls ----------------
type Num = { t: 'num'; path: string[]; label: string; min: number; max: number; step: number; repaint?: boolean }
type Sel = { t: 'sel'; path: string[]; label: string; opts: [string, string][] }
type Chk = { t: 'chk'; path: string[]; label: string }
type Own = { t: 'own'; kind: SoldierKind; key: Shared; label: string; min: number; max: number; step: number }
type Ctl = Num | Sel | Chk | Own | { t: 'h'; label: string } | { t: 'colors' }
type SoldierKind = 'rifle' | 'mg' | 'bazooka' | 'flame'
type Tab = 'all' | SoldierKind | 'tank'
const num = (path: string, label: string, min: number, max: number, step: number, repaint = false): Num => ({ t: 'num', path: path.split('.'), label, min, max, step, repaint })
const TABS: [Tab, string][] = [['all', 'All soldiers'], ['rifle', 'Rifleman'], ['mg', 'Machine gunner'], ['bazooka', 'Bazooka'], ['flame', 'Flamer'], ['tank', 'Tank']]
const SHARED: [Shared, string, number, number, number][] = [
  ['figureSize', 'Soldier size', 0.8, 2, 0.05],
  ['headSize', 'Head size', 0.6, 1.1, 0.02],
  ['bodyWidth', 'Body width', 0.7, 1.2, 0.02],
  ['bodyHeight', 'Body height', 0.8, 1.4, 0.02],
  ['outline', 'Outline thickness', 0, 1.6, 0.05],
  ['chamfer', 'Corner cut on limbs', 0, 1, 0.05],
  ['shine', 'Shine', 0, 0.6, 0.01],
  ['grime', 'Dirt', 0, 2.5, 0.05],
  ['recoil', 'Recoil', 0, 3, 0.1],
]
const HATS: [Hat, string][] = [['pot', 'Steel pot (WWII)'], ['brodie', 'Dish helmet (WWII)'], ['boonie', 'Boonie hat (Vietnam)'], ['shako', 'Shako (Napoleonic)'], ['bicorne', 'Bicorne (Napoleonic)']]
const PACKS: [Pack, string][] = [['none', 'None'], ['field', 'Haversack'], ['bedroll', 'Haversack and bedroll'], ['ammo', 'Ammo box'], ['alice', 'Frame pack (Vietnam)'], ['knapsack', 'Knapsack and blanket (Napoleonic)']]
const GUNS: Record<SoldierKind, [string, string][]> = {
  rifle: [['rifle', 'Bolt rifle (WWII)'], ['musket', 'Musket (Napoleonic)'], ['assault', 'Assault rifle (Vietnam)']],
  mg: [['heavy', 'Heavy, water-cooled (WWII)'], ['light', 'Light, belt-fed (Vietnam)']],
  bazooka: [['tube', 'Bazooka tube'], ['flared', 'Tube with blast cone'], ['rocket', 'Rocket launcher with warhead']],
  flame: [['twin', 'Twin tanks'], ['single', 'One big tank'], ['triple', 'Three tanks']],
}
function controls(tab: Tab): Ctl[] {
  if (tab === 'all') return [
    { t: 'h', label: 'Shape and finish (every soldier, unless a type has its own)' },
    ...SHARED.map(([k, l, a, b, st]) => num(k, l, a, b, st)),
    { t: 'h', label: 'Plastic' },
    num('colorDrift', 'Shade differences', 0, 0.4, 0.01, true), num('dirtDrift', 'Dusty plastic', 0, 0.6, 0.01, true),
    { t: 'h', label: 'Team colors' }, { t: 'colors' },
    { t: 'h', label: 'Motion' },
    num('walkBob', 'Walk hop', 0, 4, 0.1), num('walkSway', 'Walk sway', 0, 0.2, 0.005), num('meltTime', 'Melt time (s)', 0.3, 5, 0.1),
    { t: 'h', label: 'Map view (game)' },
    num('figureZoom', 'Figures from zoom', 1, 4, 0.1), num('iconSize', 'Icon size', 3, 12, 0.5),
    { t: 'chk', path: ['iconPuddles'], label: 'Puddles in icon view' }, { t: 'chk', path: ['iconHelmets'], label: 'Helmets in icon view' },
  ]
  if (tab === 'tank') return [
    { t: 'h', label: 'Hull' }, num('tankSize', 'Tank size', 0.7, 1.8, 0.05), num('tank.hullHeight', 'Hull height', 0.5, 1.6, 0.05), num('tank.wheels', 'Road wheels', 3, 8, 1),
    { t: 'h', label: 'Turret' },
    { t: 'sel', path: ['tank', 'turret'], label: 'Turret shape', opts: [['round', 'Round'], ['box', 'Boxy']] },
    num('tank.turretSize', 'Turret size', 0.6, 1.5, 0.05), { t: 'chk', path: ['tank', 'hatch'], label: "Commander's hatch" }, { t: 'chk', path: ['tank', 'turretMg'], label: 'Machine gun on the roof' },
    { t: 'h', label: 'Gun' }, num('tank.barrelLength', 'Barrel length', 0.5, 1.6, 0.05), num('tank.barrelThick', 'Barrel thickness', 0.5, 2, 0.05),
  ]
  const k = 'kits.' + tab, P = (f: string) => [ 'kits', tab, f ]
  return [
    { t: 'h', label: 'Gear' },
    { t: 'sel', path: P('hat'), label: 'Headgear', opts: HATS }, { t: 'sel', path: P('pack'), label: 'On the back', opts: PACKS },
    { t: 'chk', path: P('canteen'), label: 'Canteen' }, { t: 'chk', path: P('pouches'), label: 'Belt pouches' },
    { t: 'chk', path: P('bandolier'), label: 'Bandolier' }, { t: 'chk', path: P('crossbelts'), label: 'Cross belts (Napoleonic)' },
    { t: 'chk', path: P('radio'), label: 'Field radio' },
    { t: 'h', label: 'Weapon' },
    { t: 'sel', path: P('gun'), label: 'Style', opts: GUNS[tab] },
    num(k + '.gunLength', 'Length', 0.6, 1.5, 0.05), num(k + '.gunThick', 'Thickness', 0.6, 1.6, 0.05),
    ...(tab === 'rifle' ? [{ t: 'chk', path: P('bayonet'), label: 'Bayonet' } as Chk] : []),
    { t: 'h', label: 'Pose' },
    num(k + '.lean', 'Lean forward (degrees)', -10, 25, 1), num(k + '.stride', 'Stance width', 0.6, 1.6, 0.05),
    { t: 'h', label: 'Body (own sizes, or the same as All soldiers)' },
    ...SHARED.map(([key, label, min, max, step]): Own => ({ t: 'own', kind: tab, key, label, min, max, step })),
  ]
}
const COLORS: [keyof TeamColors, string][] = [['col', 'Body'], ['deep', 'Shade'], ['light', 'Light'], ['ink', 'Outline'], ['tread', 'Treads']]

const TAB_STORE = 'kao-lab-tab'
let tab: Tab = 'all'
try { const t = localStorage.getItem(TAB_STORE) as Tab; if (TABS.some(([k]) => k === t)) tab = t } catch (_) { /* */ }

function fmt(v: number, step: number) { return step >= 1 ? String(v) : v.toFixed(step < 0.01 ? 3 : 2) }
const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
let uid = 0
function buildTabs() {
  const bar = $('tabs'); bar.innerHTML = ''
  for (const [k, label] of TABS) {
    const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.textContent = label; b.setAttribute('aria-selected', String(k === tab))
    b.addEventListener('click', () => { tab = k; try { localStorage.setItem(TAB_STORE, k) } catch (_) { /* */ } buildControls(); repaint() })
    bar.appendChild(b)
  }
}
function buildControls() {
  buildTabs()
  const box = $('panel'); box.innerHTML = ''
  for (const c of controls(tab)) {
    if (c.t === 'h') { const h = document.createElement('h2'); h.textContent = c.label; box.appendChild(h); continue }
    if (c.t === 'colors') { box.appendChild(colorBox()); continue }
    const id = 'ctl-' + uid++
    const row = document.createElement('div')
    if (c.t === 'own') {
      const kit = LOOK.kits[c.kind], has = () => kit.own[c.key] != null, val = () => kit.own[c.key] ?? LOOK[c.key]
      row.className = 'srow'
      const paint = () => {
        row.classList.toggle('changed', has())
        row.querySelector('.sv')!.textContent = fmt(val(), c.step)
        row.querySelector('.who')!.textContent = has() ? '' : 'same as All'
        ;(row.querySelector('.toall') as HTMLElement).hidden = !has()
        ;(row.querySelector('input') as HTMLInputElement).value = String(val())
      }
      row.innerHTML = `<label class="sl" for="${id}">${esc(c.label)} <span class="who"></span></label><span class="sv"></span><input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}"><button type="button" class="toall">Back to All</button>`
      row.querySelector('input')!.addEventListener('input', e => { kit.own[c.key] = Number((e.target as HTMLInputElement).value); paint(); changedAny() })
      row.querySelector('.toall')!.addEventListener('click', () => { delete kit.own[c.key]; paint(); changedAny() })
      paint(); box.appendChild(row); continue
    }
    const def = getP(DEFAULT as Obj, c.path), cur = () => getP(LOOK as Obj, c.path)
    const mark = () => row.classList.toggle('changed', cur() !== def)
    if (c.t === 'num') {
      row.className = 'srow'
      row.innerHTML = `<label class="sl" for="${id}">${esc(c.label)}</label><span class="sv">${fmt(cur(), c.step)}</span><input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${cur()}">`
      const inp = row.querySelector('input')!
      inp.addEventListener('input', () => { setP(LOOK as Obj, c.path, Number(inp.value)); row.querySelector('.sv')!.textContent = fmt(cur(), c.step); mark(); if (c.repaint) repaint(); changedAny() })
    } else if (c.t === 'sel') {
      row.className = 'srow sel'
      row.innerHTML = `<label class="sl" for="${id}">${esc(c.label)}</label><select id="${id}">${c.opts.map(([v, l]) => `<option value="${v}"${v === cur() ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      const inp = row.querySelector('select')!
      inp.addEventListener('change', () => { setP(LOOK as Obj, c.path, inp.value); mark(); changedAny() })
    } else {
      row.className = 'srow check'
      const isNum = typeof def === 'number'
      row.innerHTML = `<input type="checkbox" id="${id}"${cur() ? ' checked' : ''}><label for="${id}">${esc(c.label)}</label>`
      const inp = row.querySelector('input')!
      inp.addEventListener('change', () => { setP(LOOK as Obj, c.path, isNum ? (inp.checked ? 1 : 0) : inp.checked); mark(); changedAny() })
    }
    mark(); box.appendChild(row)
  }
  changedAny()
}
function colorBox() {
  const cbox = document.createElement('div'); cbox.className = 'cols'
  for (const side of ['khaki', 'olive'] as const) {
    const g = document.createElement('div'); g.className = 'cgroup'
    g.innerHTML = `<div class="cg">${side === 'khaki' ? 'Khaki' : 'Olive'}</div>`
    for (const [c, label] of COLORS) {
      const id = `c-${side}-${c}`, changed = LOOK[side][c] !== DEFAULT[side][c]
      const l = document.createElement('label'); l.className = 'crow' + (changed ? ' changed' : ''); l.htmlFor = id
      l.innerHTML = `<input type="color" id="${id}" value="${LOOK[side][c]}"><span>${label}</span>`
      g.appendChild(l)
      const inp = l.querySelector('input')!
      inp.addEventListener('input', () => { LOOK[side][c] = inp.value; l.classList.toggle('changed', LOOK[side][c] !== DEFAULT[side][c]); repaint(); changedAny() })
    }
    cbox.appendChild(g)
  }
  return cbox
}
// only what differs from the game, nested like LOOK
function diffOf(cur: Obj, def: Obj): Obj {
  const out: Obj = {}
  for (const k in def) {
    if (k === 'own') { if (JSON.stringify(cur.own) !== JSON.stringify(def.own)) out.own = { ...cur.own } }
    else if (typeof def[k] === 'object') { const d = diffOf(cur[k], def[k]); if (Object.keys(d).length) out[k] = d }
    else if (cur[k] !== def[k]) out[k] = cur[k]
  }
  return out
}
const diff = () => diffOf(LOOK as Obj, DEFAULT as Obj)
const count = (o: Obj): number => Object.entries(o).reduce((n, [k, v]) => n + (k !== 'own' && v && typeof v === 'object' ? count(v) : k === 'own' ? Object.keys(v).length : 1), 0)
function changedAny() {
  const n = count(diff())
  $('changed').textContent = n ? `${n} change${n > 1 ? 's' : ''} from the game` : 'Same as the game'
  save()
  // a dot on each tab that holds changes
  const d = diff(), btns = $('tabs').querySelectorAll('button')
  TABS.forEach(([k], i) => btns[i]?.classList.toggle('dot', k === 'all' ? Object.keys(d).some(x => x !== 'kits' && x !== 'tank' && x !== 'tankSize') : k === 'tank' ? !!(d.tank || d.tankSize) : !!d.kits?.[k]))
}
$('copy').addEventListener('click', async () => {
  const text = 'Figure lab look settings (changes from the game):\n' + JSON.stringify(diff(), null, 2)
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => { assign(DEFAULT); buildControls(); repaint(); $('copied').textContent = '' })
$('shuffle').addEventListener('click', () => repaint())

// ---------------- pose sheet: every sculpt, every facing, both teams ----------------
// The All soldiers tab shows every type; a type's tab shows that type big on a turntable
// beside its poses.
const sheet = $('sheet') as HTMLCanvasElement, sctx = sheet.getContext('2d')!
type RowKind = FigKind | 'mgProne' | 'tank' | 'death' | 'icon'
const ROWS: { kind: RowKind; label: string; tab: Tab | '' }[] = [
  { kind: 'rifle', label: 'Rifleman', tab: 'rifle' }, { kind: 'rifleAim', label: 'Rifle firing', tab: 'rifle' },
  { kind: 'mg', label: 'Gunner', tab: 'mg' }, { kind: 'mgProne', label: 'Gunner firing', tab: 'mg' },
  { kind: 'bazooka', label: 'Bazooka', tab: 'bazooka' }, { kind: 'flame', label: 'Flamer', tab: 'flame' },
  { kind: 'tank', label: 'Tank', tab: 'tank' }, { kind: 'death', label: 'Falling, melting', tab: '' }, { kind: 'icon', label: 'Map icons', tab: '' },
]
const FACES = [0, Math.PI, Math.PI / 2, -Math.PI / 2] // right, left, toward you, away
const COLS = 8
let pals: { P: Pal; g: Grime }[][] = []
function repaint() {
  pals = ROWS.map(() => Array.from({ length: COLS + 1 }, (_, c) => ({ P: F.variedPal(c < 4 || c === COLS ? 'khaki' : 'olive'), g: F.makeGrime() })))
  $('sheettag').textContent = tab === 'all' ? 'Poses · right · left · toward · away' : `${TABS.find(([k]) => k === tab)![1]} · turning`
}
const puddleN = Array.from({ length: 9 }, () => 0.75 + Math.random() * 0.45)

// one figure in one pose and facing, feet at the current origin; z = pixels per game unit
function drawPose(kind: RowKind, face: number, side: 'khaki' | 'olive', P: Pal, g: Grime, z: number, t: number, c: number, cellH: number) {
  const ctx = sctx
  if (kind === 'icon') {
    ctx.translate(0, -cellH * 0.28); const kinds = ['rifle', 'mg', 'bazooka', 'tank']
    F.glyph(kinds[c % 4], face, face + Math.sin(t) * 0.6, P, side, LOOK.iconSize, 1); return
  }
  if (kind === 'tank') {
    const k = z * LOOK.tankSize * 0.75; ctx.translate(0, -cellH * 0.12); ctx.scale(k, k)
    const kick = Math.max(0, 1 - ((t + c * 0.3) % 2.4) * 4) * LOOK.recoil
    ctx.translate(-Math.cos(face) * kick * 1.6, -Math.sin(face) * kick * 0.8)
    F.tankArrow(face, P); F.drawTank(face, face, P, t * 20, kick); return
  }
  const fk: FigKind = kind === 'death' ? (c % 4 === 3 ? 'mg' : 'rifle') : kind === 'mgProne' ? 'mg' : kind
  const k = z * F.lk(fk, 'figureSize') * 0.85; ctx.scale(k, k)
  ctx.fillStyle = 'rgba(70,48,18,.3)'; ctx.beginPath(); ctx.ellipse(2.5, 0.8, kind === 'mgProne' ? 12 : 8.5, 3.2, 0, 0, 7); ctx.fill()
  if (kind === 'death') {
    const cyc = LOOK.meltTime + 2.4, tt = (t + c * 0.25) % cyc, p = Math.min(1, tt / 0.55)
    const th = p < 0.65 ? 1.5 * (p / 0.65) ** 2 : 1.5 - 0.2 * Math.sin(((p - 0.65) / 0.35) * Math.PI)
    const m = Math.max(0, Math.min(1, (tt - 0.95) / LOOK.meltTime)), sign = c % 2 ? -1 : 1
    if (m > 0) F.drawPuddle(sign * 7, 0, 8.5 * (0.25 + 0.75 * m), P, puddleN, 1)
    if (m < 1) { ctx.globalAlpha = 1 - m * 0.5; ctx.scale(1 + m * 0.35, 1 - m * 0.88); ctx.rotate(th * sign); ctx.scale(sign, 1); F.figure(fk, 'side', false, P, c % 4 >= 2, false, g) }
    return
  }
  F.arrowUp(face, P, 6.5, 12)
  const walking = kind === 'rifle' || kind === 'mg' || kind === 'bazooka' || kind === 'flame'
  const firing = kind === 'rifleAim' || kind === 'mgProne'
  const ph = t * 10.5 + c
  const kick = firing ? Math.max(0, 1 - ((t * (kind === 'mgProne' ? 6 : 1.2) + c * 0.2) % 1) * 5) : 0
  const kb = 1.4 * F.lk(fk, 'recoil')
  ctx.translate(-Math.cos(face) * kick * kb, -Math.sin(face) * kick * kb * 0.5 - (walking ? Math.abs(Math.sin(ph)) * LOOK.walkBob : 0))
  if (walking && LOOK.walkSway) ctx.rotate(Math.sin(ph) * LOOK.walkSway)
  const vw = F.viewFor(face)
  ctx.scale(F.lk(fk, 'bodyWidth') * (vw.flip ? -1 : 1), F.lk(fk, 'bodyHeight'))
  F.figure(fk, vw.view, kind === 'mgProne', P, false, kind === 'flame' && Math.sin(t * 9) > 0, g)
}

function drawSheet(t: number) {
  const r = sheet.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
  if (sheet.width !== Math.round(r.width * dpr) || sheet.height !== Math.round(r.height * dpr)) { sheet.width = Math.round(r.width * dpr); sheet.height = Math.round(r.height * dpr) }
  const ctx = sctx; F.setCtx(ctx)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#d6bf8e'; ctx.fillRect(0, 0, r.width, r.height)
  const rows = ROWS.map((row, i) => ({ ...row, i })).filter(row => tab === 'all' || row.tab === tab)
  // turntable: the type's own figure, big, turning a quarter every 1.4 s; it swaps to its firing pose every other turn
  let x0 = 0
  if (tab !== 'all') {
    const heroW = Math.min(r.width * 0.36, r.height * 0.95); x0 = heroW
    ctx.fillStyle = 'rgba(90,70,40,.1)'; ctx.fillRect(0, 0, heroW, r.height)
    const turn = Math.floor(t / 1.4), face = [0, Math.PI / 2, Math.PI, -Math.PI / 2][turn % 4]
    const kind = rows[Math.floor(turn / 4) % rows.length].kind, { P, g } = pals[rows[0].i][COLS]
    const z = kind === 'tank' ? Math.min(heroW / 72, r.height / 40) / 0.75 : Math.min(heroW / 40, r.height / 33)
    ctx.save(); ctx.translate(heroW / 2, r.height * (kind === 'tank' ? 0.7 : 0.86)); drawPose(kind, face, 'khaki', P, g, z, t, 0, r.height); ctx.restore()
  }
  // All soldiers: one row per pose, khaki then olive across. A type's tab: khaki and olive on rows of their own, so the figures draw bigger.
  const one = tab !== 'all', cols = one ? 4 : COLS
  const lines = one ? rows.flatMap(row => [{ ...row, olive: false }, { ...row, olive: true }]) : rows.map(row => ({ ...row, olive: false }))
  const top = 30, labW = r.width - x0 < 560 ? 0 : 92, cw = (r.width - x0 - labW) / cols, ch = (r.height - top) / lines.length
  // pixels per game unit, sized so the biggest sculpt fits a cell (tanks are wider and lower)
  const zOf = (kind: RowKind) => one && kind === 'tank' ? Math.min(cw / 60, ch / 30) / 0.75 : Math.min(cw / 34, ch / (one ? 31 : 27))
  ctx.font = '600 12px "Barlow Condensed", "Arial Narrow", sans-serif'; ctx.textBaseline = 'middle'
  lines.forEach((row, ri) => {
    const y0 = top + ri * ch
    if (ri % 2) { ctx.fillStyle = 'rgba(90,70,40,.07)'; ctx.fillRect(x0, y0, r.width - x0, ch) }
    if (labW) { ctx.fillStyle = '#4a3c28'; ctx.fillText((one ? `${row.label} · ${row.olive ? 'olive' : 'khaki'}` : row.label).toUpperCase(), x0 + 8, y0 + ch / 2) }
    for (let c = 0; c < cols; c++) {
      const cc = row.olive ? c + 4 : c, face = FACES[cc % 4], side = cc < 4 ? 'khaki' : 'olive', { P, g } = pals[row.i][cc]
      ctx.save(); ctx.translate(x0 + labW + c * cw + cw / 2, y0 + ch * 0.84)
      drawPose(row.kind, face, side, P, g, zOf(row.kind), t, cc, ch)
      ctx.restore()
    }
  })
  if (one) return
  // team divider
  ctx.strokeStyle = 'rgba(60,44,20,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + labW + 4 * cw, 0); ctx.lineTo(x0 + labW + 4 * cw, r.height); ctx.stroke()
}

// ---------------- live skirmish: the real sim and the real renderer ----------------
const arena: MissionDef = {
  id: 'lab', number: 0, name: 'Lab', sub: '', biome: 'Desert', pitch: '', size: { w: 640, h: 380 }, mapSeed: 3, obstacles: [], points: [],
  anchors: { rally: { x: 320, y: 360 } }, terrain: { biome: 'desert', seed: 3, wadis: [], tracks: [], tape: { x: 0, y: 0, w: 0, h: 0, label: '' } },
  music: 'theme1', phoneCamera: { x: 320, y: 190 }, powers: [], standardPowers: [], medals: { speed: [0, 0], carnage: [0, 0, 0], thrift: [0, 0, 0] }, ribbons: [],
  briefing: { short: '', tip: '', intro: '', rules: [] },
  setup() {}, tick() {},
  checkEnd(sim) {
    const k = sim.units.some(u => u.alive && u.side === 'khaki'), o = sim.units.some(u => u.alive && u.side === 'olive')
    return !o ? 'win' : !k ? 'lose' : null
  },
  hud: () => [], endText: () => ({ title: '', text: '' }),
}
const skCv = $('skirmish') as HTMLCanvasElement
const rend = new Renderer(skCv); rend.hud = false; rend.forceFigures = true
let sim: Sim, overAt = 0
function newFight() {
  sim = new Sim(arena, { seed: (Math.random() * 1e9) | 0, noRifles: true })
  const line = (n: number, x: number) => Array.from({ length: n }, (_, i) => ({ x, y: 190 + (i - (n - 1) / 2) * 34 }))
  const team: UnitKind[] = ['rifle', 'rifle', 'rifle', 'mg', 'bazooka', 'flame']
  const A = sim.makeSquad('khaki', 'special', 'Lab A', 'A', line(team.length, 90), team)
  const B = sim.makeSquad('olive', 'olive', 'Lab B', 'B', line(team.length, 550), team, { ai: 'assault' })
  const TA = sim.makeSquad('khaki', 'special', 'Lab T', 'T', [{ x: 60, y: 80 }], ['tank'])
  const TB = sim.makeSquad('olive', 'olive', 'Lab U', 'U', [{ x: 580, y: 300 }], ['tank'], { ai: 'assault' })
  sim.issue(A, 'attack', 470, 190, true); sim.issue(B, 'attack', 170, 190, true)
  sim.issue(TA, 'attack', 500, 300, true); sim.issue(TB, 'attack', 140, 80, true)
  rend.setSim(sim); rend.zoomAt(1.4, rend.view.cw / 2, rend.view.ch / 2); overAt = 0
}
newFight()
$('again').addEventListener('click', newFight)
new ResizeObserver(() => rend.resize()).observe(skCv)

let last = performance.now(), acc = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  acc += dt; let n = 0
  while (acc >= DT && n < 10) { if (!sim.over) sim.tick(DT); acc -= DT; n++ }
  if (n >= 10) acc = 0
  for (const ev of sim.drainEvents()) if (ev.e !== 'radio' && ev.e !== 'banner' && ev.e !== 'end') rend.apply(ev, () => {})
  rend.step(dt); rend.render({ squads: [], all: false }, null)
  if (sim.over || sim.t > 90) { overAt ||= now; if (now - overAt > 3000) newFight() }
  drawSheet(now / 1000)
  requestAnimationFrame(frame)
}
repaint()
buildControls()
requestAnimationFrame(frame)
guardSliders()
