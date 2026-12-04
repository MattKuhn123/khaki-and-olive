// The look half of the unit lab (it was the figure lab): sliders that tune how the toy soldiers
// look, and a sheet that draws a unit's figure in every pose and facing. It draws with the
// game's own figure code (render/figures.ts) and edits the same LOOK object (data/look.ts) the
// game reads, so what you see here is what ships.
import { LOOK, type Hat, type Kit, type Pack, type Shared, type TeamColors } from './data/look'
import { bodyOf, STATS, type Body } from './data/stats'
import * as F from './render/figures'
import type { FigKind, Grime, Pal } from './render/figures'

type Obj = Record<string, any>
export const ARMY = '*army' // the roster entry for the look every soldier shares
const DEFAULT = JSON.parse(JSON.stringify(LOOK)) as typeof LOOK
const kits = LOOK.kits as Record<string, Kit>
const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o))

// ---------------- saved tinkering ----------------
const STORE = 'kao-lab-look' // the figure lab's key, so earlier tinkering carries over
// copy saved values onto LOOK, keeping each setting's type; a kit's 'own' list is replaced whole
function merge(dst: Obj, src: Obj, def: Obj) {
  for (const k in def) {
    const v = src?.[k]; if (v == null) continue
    if (k === 'own') { dst.own = {}; for (const o in v) if (typeof (LOOK as Obj)[o] === 'number') dst.own[o] = Number(v[o]) }
    else if (typeof def[k] === 'object') merge(dst[k], v, def[k])
    else dst[k] = typeof def[k] === 'number' ? Number(v) : typeof def[k] === 'boolean' ? !!v : String(v)
  }
}
function assign(src: Obj) {
  merge(LOOK as Obj, src, DEFAULT as Obj)
  // new units' own gear: start from the plain rifleman kit shape, then take the saved values
  for (const k in kits) if (!(k in DEFAULT.kits)) delete kits[k]
  for (const k in src?.kits ?? {}) if (!(k in DEFAULT.kits)) { kits[k] = clone(DEFAULT.kits.rifle); merge(kits[k], src.kits[k], DEFAULT.kits.rifle) }
}
export function loadLook(alive: (id: string) => boolean) {
  try { const s = localStorage.getItem(STORE); if (s) assign(JSON.parse(s)) } catch (_) { /* private mode: start from the game's look */ }
  for (const k in kits) if (!(k in DEFAULT.kits) && !alive(k)) delete kits[k]
}
export function saveLook() { try { localStorage.setItem(STORE, JSON.stringify(LOOK)) } catch (_) { /* */ } }
export function resetLook() { assign(DEFAULT) }
export const hasOwnKit = (id: string) => id in kits
export function dropKit(id: string) { if (!(id in DEFAULT.kits)) delete kits[id] }
// a unit's body changed: keep its gear, but give it a weapon style its new body can carry
export function fitKit(id: string) {
  const k = kits[id], b = bodyOf(id)
  if (k && b !== 'tank' && !GUNS[b].some(([g]) => g === k.gun)) k.gun = DEFAULT.kits[b].gun
}

// only what differs from the game, nested like LOOK; a new unit's own gear comes in full
function diffOf(cur: Obj, def: Obj): Obj {
  const out: Obj = {}
  for (const k in def) {
    if (k === 'own') { if (JSON.stringify(cur.own) !== JSON.stringify(def.own)) out.own = { ...cur.own } }
    else if (typeof def[k] === 'object') { const d = diffOf(cur[k], def[k]); if (Object.keys(d).length) out[k] = d }
    else if (cur[k] !== def[k]) out[k] = cur[k]
  }
  return out
}
export function lookDiff(): Obj {
  const d = diffOf(LOOK as Obj, DEFAULT as Obj)
  for (const k in kits) if (!(k in DEFAULT.kits)) (d.kits ??= {})[k] = { new: true, ...clone(kits[k]) }
  return d
}
export const countLook = (o: Obj): number => Object.entries(o).reduce((n, [k, v]) => n + (v?.new ? 1 : k !== 'own' && v && typeof v === 'object' ? countLook(v) : k === 'own' ? Object.keys(v).length : 1), 0)
// does this roster entry hold look changes?
export function lookChanged(id: string) {
  const d = lookDiff()
  if (id === ARMY) return Object.keys(d).some(x => x !== 'kits' && x !== 'tank' && x !== 'tankSize')
  if (bodyOf(id) === 'tank') return !!(d.tank || d.tankSize)
  return !!d.kits?.[id]
}

// ---------------- the controls ----------------
type Num = { t: 'num'; path: string[]; label: string; min: number; max: number; step: number; repaint?: boolean }
type Sel = { t: 'sel'; path: string[]; label: string; opts: [string, string][] }
type Chk = { t: 'chk'; path: string[]; label: string }
type Own = { t: 'own'; kit: string; key: Shared; label: string; min: number; max: number; step: number }
type Ctl = Num | Sel | Chk | Own | { t: 'h'; label: string; note?: string } | { t: 'colors' } | { t: 'btn'; label: string; run: () => void }
const num = (path: string, label: string, min: number, max: number, step: number, repaint = false): Num => ({ t: 'num', path: path.split('.'), label, min, max, step, repaint })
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
type Soldier = Exclude<Body, 'tank'>
const GUNS: Record<Soldier, [string, string][]> = {
  rifle: [['rifle', 'Bolt rifle (WWII)'], ['musket', 'Musket (Napoleonic)'], ['assault', 'Assault rifle (Vietnam)']],
  mg: [['heavy', 'Heavy, water-cooled (WWII)'], ['light', 'Light, belt-fed (Vietnam)']],
  bazooka: [['tube', 'Bazooka tube'], ['flared', 'Tube with blast cone'], ['rocket', 'Rocket launcher with warhead']],
  flame: [['twin', 'Twin tanks'], ['single', 'One big tank'], ['triple', 'Three tanks']],
}
const BODY_NAME: Record<Body, string> = { rifle: 'Rifleman', mg: 'Machine gunner', bazooka: 'Bazooka', flame: 'Flamer', tank: 'Tank' }
const COLORS: [keyof TeamColors, string][] = [['col', 'Body'], ['deep', 'Shade'], ['light', 'Light'], ['ink', 'Outline'], ['tread', 'Treads']]

function controls(id: string, rebuild: () => void): Ctl[] {
  if (id === ARMY) return [
    { t: 'h', label: 'Shape and finish', note: 'Every soldier, unless a unit has its own.' },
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
  const body = bodyOf(id)
  if (body === 'tank') return [
    { t: 'h', label: 'Hull', note: Object.keys(STATS.units).filter(k => bodyOf(k) === 'tank').length > 1 ? 'Every tank shares this look.' : '' },
    num('tankSize', 'Tank size', 0.7, 1.8, 0.05), num('tank.hullHeight', 'Hull height', 0.5, 1.6, 0.05), num('tank.wheels', 'Road wheels', 3, 8, 1),
    { t: 'h', label: 'Turret' },
    { t: 'sel', path: ['tank', 'turret'], label: 'Turret shape', opts: [['round', 'Round'], ['box', 'Boxy']] },
    num('tank.turretSize', 'Turret size', 0.6, 1.5, 0.05), { t: 'chk', path: ['tank', 'hatch'], label: "Commander's hatch" }, { t: 'chk', path: ['tank', 'turretMg'], label: 'Machine gun on the roof' },
    { t: 'h', label: 'Gun' }, num('tank.barrelLength', 'Barrel length', 0.5, 1.6, 0.05), num('tank.barrelThick', 'Barrel thickness', 0.5, 2, 0.05),
  ]
  // a new unit wears its body's gear until it gets its own
  if (!(id in kits)) return [
    { t: 'h', label: 'Gear', note: `Wears the ${BODY_NAME[body]}'s gear, so changing that changes this one too.` },
    { t: 'btn', label: 'Give it its own gear', run: () => { kits[id] = clone(kits[body]); rebuild() } },
  ]
  const k = 'kits.' + id, P = (f: string) => ['kits', id, f]
  return [
    { t: 'h', label: 'Gear', note: id in DEFAULT.kits ? '' : 'Its own gear, separate from the other units.' },
    { t: 'sel', path: P('hat'), label: 'Headgear', opts: HATS }, { t: 'sel', path: P('pack'), label: 'On the back', opts: PACKS },
    { t: 'chk', path: P('canteen'), label: 'Canteen' }, { t: 'chk', path: P('pouches'), label: 'Belt pouches' },
    { t: 'chk', path: P('bandolier'), label: 'Bandolier' }, { t: 'chk', path: P('crossbelts'), label: 'Cross belts (Napoleonic)' },
    { t: 'chk', path: P('radio'), label: 'Field radio' },
    { t: 'h', label: 'Weapon' },
    { t: 'sel', path: P('gun'), label: 'Style', opts: GUNS[body] },
    num(k + '.gunLength', 'Length', 0.6, 1.5, 0.05), num(k + '.gunThick', 'Thickness', 0.6, 1.6, 0.05),
    ...(body === 'rifle' ? [{ t: 'chk', path: P('bayonet'), label: 'Bayonet' } as Chk] : []),
    { t: 'h', label: 'Pose' },
    num(k + '.lean', 'Lean forward (degrees)', -10, 25, 1), num(k + '.stride', 'Stance width', 0.6, 1.6, 0.05),
    { t: 'h', label: 'Body', note: 'Its own sizes, or the same as the Army look.' },
    ...SHARED.map(([key, label, min, max, step]): Own => ({ t: 'own', kit: id, key, label, min, max, step })),
    ...(id in DEFAULT.kits ? [] : [{ t: 'btn', label: `Wear the ${BODY_NAME[body]}'s gear again`, run: () => { delete kits[id]; rebuild() } } as Ctl]),
  ]
}

const getP = (o: Obj, path: string[]): any => path.reduce((a, k) => a?.[k], o)
const setP = (o: Obj, path: string[], v: unknown) => { const last = path[path.length - 1]; getP(o, path.slice(0, -1))[last] = v }
const getDef = (path: string[]) => (path[0] === 'kits' && !(path[1] in DEFAULT.kits) ? undefined : getP(DEFAULT as Obj, path))
const fmt = (v: number, step: number) => (step >= 1 ? String(v) : v.toFixed(step < 0.01 ? 3 : 2))
const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
let uid = 0

// fill a panel with the look controls for one roster entry; changed() runs after every edit
export function buildLook(box: HTMLElement, id: string, changed: (repaint?: boolean) => void) {
  box.innerHTML = ''
  const rebuild = () => { buildLook(box, id, changed); changed(true) }
  for (const c of controls(id, rebuild)) {
    if (c.t === 'h') {
      const h = document.createElement('h2'); h.textContent = c.label; box.appendChild(h)
      if (c.note) { const p = document.createElement('p'); p.className = 'note'; p.textContent = c.note; box.appendChild(p) }
      continue
    }
    if (c.t === 'colors') { box.appendChild(colorBox(changed)); continue }
    if (c.t === 'btn') { const b = document.createElement('button'); b.type = 'button'; b.className = 'inline'; b.textContent = c.label; b.addEventListener('click', c.run); box.appendChild(b); continue }
    const cid = 'lk-' + uid++
    const row = document.createElement('div')
    if (c.t === 'own') {
      const kit = kits[c.kit], has = () => kit.own[c.key] != null, val = () => kit.own[c.key] ?? LOOK[c.key]
      row.className = 'srow'
      const paint = () => {
        row.classList.toggle('changed', has())
        row.querySelector('.sv')!.textContent = fmt(val(), c.step)
        row.querySelector('.who')!.textContent = has() ? '' : 'same as Army look'
        ;(row.querySelector('.toall') as HTMLElement).hidden = !has()
        ;(row.querySelector('input') as HTMLInputElement).value = String(val())
      }
      row.innerHTML = `<label class="sl" for="${cid}">${esc(c.label)} <span class="who"></span></label><span class="sv"></span><input type="range" id="${cid}" min="${c.min}" max="${c.max}" step="${c.step}"><button type="button" class="toall">Back to Army look</button>`
      row.querySelector('input')!.addEventListener('input', e => { kit.own[c.key] = Number((e.target as HTMLInputElement).value); paint(); changed() })
      row.querySelector('.toall')!.addEventListener('click', () => { delete kit.own[c.key]; paint(); changed() })
      paint(); box.appendChild(row); continue
    }
    const def = getDef(c.path), cur = () => getP(LOOK as Obj, c.path)
    const mark = () => row.classList.toggle('changed', def !== undefined && cur() !== def)
    if (c.t === 'num') {
      row.className = 'srow'
      row.innerHTML = `<label class="sl" for="${cid}">${esc(c.label)}</label><span class="sv">${fmt(cur(), c.step)}</span><input type="range" id="${cid}" min="${c.min}" max="${c.max}" step="${c.step}" value="${cur()}">`
      const inp = row.querySelector('input')!
      inp.addEventListener('input', () => { setP(LOOK as Obj, c.path, Number(inp.value)); row.querySelector('.sv')!.textContent = fmt(cur(), c.step); mark(); changed(c.repaint) })
    } else if (c.t === 'sel') {
      row.className = 'srow sel'
      row.innerHTML = `<label class="sl" for="${cid}">${esc(c.label)}</label><select id="${cid}">${c.opts.map(([v, l]) => `<option value="${v}"${v === cur() ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      const inp = row.querySelector('select')!
      inp.addEventListener('change', () => { setP(LOOK as Obj, c.path, inp.value); mark(); changed() })
    } else {
      row.className = 'srow check'
      const isNum = typeof getP(LOOK as Obj, c.path) === 'number'
      row.innerHTML = `<input type="checkbox" id="${cid}"${cur() ? ' checked' : ''}><label for="${cid}">${esc(c.label)}</label>`
      const inp = row.querySelector('input')!
      inp.addEventListener('change', () => { setP(LOOK as Obj, c.path, isNum ? (inp.checked ? 1 : 0) : inp.checked); mark(); changed() })
    }
    mark(); box.appendChild(row)
  }
}
function colorBox(changed: (repaint?: boolean) => void) {
  const cbox = document.createElement('div'); cbox.className = 'cols'
  for (const side of ['khaki', 'olive'] as const) {
    const g = document.createElement('div'); g.className = 'cgroup'
    g.innerHTML = `<div class="cg">${side === 'khaki' ? 'Khaki' : 'Olive'}</div>`
    for (const [c, label] of COLORS) {
      const id = `c-${side}-${c}`, isChanged = LOOK[side][c] !== DEFAULT[side][c]
      const l = document.createElement('label'); l.className = 'crow' + (isChanged ? ' changed' : ''); l.htmlFor = id
      l.innerHTML = `<input type="color" id="${id}" value="${LOOK[side][c]}"><span>${label}</span>`
      g.appendChild(l)
      const inp = l.querySelector('input')!
      inp.addEventListener('input', () => { LOOK[side][c] = inp.value; l.classList.toggle('changed', LOOK[side][c] !== DEFAULT[side][c]); changed(true) })
    }
    cbox.appendChild(g)
  }
  return cbox
}

// ---------------- the pose sheet ----------------
// The Army look shows every game soldier, one pose per row, khaki then olive across. A unit
// shows its own figure big on a turntable beside its poses, khaki and olive on rows of their own.
type RowKind = FigKind | 'mgProne' | 'tank' | 'death' | 'icon'
const ARMY_ROWS: { kind: RowKind; label: string }[] = [
  { kind: 'rifle', label: 'Rifleman' }, { kind: 'rifleAim', label: 'Rifle firing' },
  { kind: 'mg', label: 'Gunner' }, { kind: 'mgProne', label: 'Gunner firing' },
  { kind: 'bazooka', label: 'Bazooka' }, { kind: 'flame', label: 'Flamer' },
  { kind: 'tank', label: 'Tank' }, { kind: 'death', label: 'Falling, melting' }, { kind: 'icon', label: 'Map icons' },
]
const BODY_ROWS: Record<Body, { kind: RowKind; label: string }[]> = {
  rifle: [{ kind: 'rifle', label: 'Walking' }, { kind: 'rifleAim', label: 'Firing' }],
  mg: [{ kind: 'mg', label: 'Walking' }, { kind: 'mgProne', label: 'Firing' }],
  bazooka: [{ kind: 'bazooka', label: 'Walking' }], flame: [{ kind: 'flame', label: 'Walking' }], tank: [{ kind: 'tank', label: 'Driving' }],
}
const FACES = [0, Math.PI, Math.PI / 2, -Math.PI / 2] // right, left, toward you, away
const COLS = 8
let pals: { P: Pal; g: Grime }[][] = []
export function newShades() { pals = ARMY_ROWS.map(() => Array.from({ length: COLS + 1 }, (_, c) => ({ P: F.variedPal(c < 4 || c === COLS ? 'khaki' : 'olive'), g: F.makeGrime() }))) }
newShades()
const puddleN = Array.from({ length: 9 }, () => 0.75 + Math.random() * 0.45)

// one figure in one pose and facing, feet at the current origin; z = pixels per game unit; kit = whose gear
function drawPose(ctx: CanvasRenderingContext2D, kind: RowKind, kit: string | undefined, face: number, side: 'khaki' | 'olive', P: Pal, g: Grime, z: number, t: number, c: number, cellH: number) {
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
  const kk = kit ?? fk
  const k = z * F.lk(kk, 'figureSize') * 0.85; ctx.scale(k, k)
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
  const kb = 1.4 * F.lk(kk, 'recoil')
  ctx.translate(-Math.cos(face) * kick * kb, -Math.sin(face) * kick * kb * 0.5 - (walking ? Math.abs(Math.sin(ph)) * LOOK.walkBob : 0))
  if (walking && LOOK.walkSway) ctx.rotate(Math.sin(ph) * LOOK.walkSway)
  const vw = F.viewFor(face)
  ctx.scale(F.lk(kk, 'bodyWidth') * (vw.flip ? -1 : 1), F.lk(kk, 'bodyHeight'))
  F.figure(fk, vw.view, kind === 'mgProne', P, false, kind === 'flame' && Math.sin(t * 9) > 0, g, kit)
}

export function drawSheet(sheet: HTMLCanvasElement, id: string, t: number) {
  const r = sheet.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
  if (!r.width || !r.height) return
  if (sheet.width !== Math.round(r.width * dpr) || sheet.height !== Math.round(r.height * dpr)) { sheet.width = Math.round(r.width * dpr); sheet.height = Math.round(r.height * dpr) }
  const ctx = sheet.getContext('2d')!; F.setCtx(ctx)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#d6bf8e'; ctx.fillRect(0, 0, r.width, r.height)
  const one = id !== ARMY, kit = one ? id : undefined
  const rows = one ? BODY_ROWS[bodyOf(id)] : ARMY_ROWS
  const palRow = (i: number) => (one ? Math.max(0, ARMY_ROWS.findIndex(a => a.kind === rows[i].kind)) : i)
  // turntable: the unit's own figure, big, turning a quarter every 1.4 s; it swaps to its firing pose every other turn
  let x0 = 0
  if (one) {
    const heroW = Math.min(r.width * 0.36, r.height * 0.95); x0 = heroW
    ctx.fillStyle = 'rgba(90,70,40,.1)'; ctx.fillRect(0, 0, heroW, r.height)
    const turn = Math.floor(t / 1.4), face = [0, Math.PI / 2, Math.PI, -Math.PI / 2][turn % 4]
    const kind = rows[Math.floor(turn / 4) % rows.length].kind, { P, g } = pals[palRow(0)][COLS]
    const z = kind === 'tank' ? Math.min(heroW / 72, r.height / 40) / 0.75 : Math.min(heroW / 40, r.height / 33)
    ctx.save(); ctx.translate(heroW / 2, r.height * (kind === 'tank' ? 0.7 : 0.86)); drawPose(ctx, kind, kit, face, 'khaki', P, g, z, t, 0, r.height); ctx.restore()
  }
  const cols = one ? 4 : COLS
  const lines = one ? rows.flatMap((row, i) => [{ ...row, i, olive: false }, { ...row, i, olive: true }]) : rows.map((row, i) => ({ ...row, i, olive: false }))
  const top = 30, labW = r.width - x0 < 560 ? 0 : 92, cw = (r.width - x0 - labW) / cols, ch = (r.height - top) / lines.length
  // pixels per game unit, sized so the biggest sculpt fits a cell (tanks are wider and lower)
  const zOf = (kind: RowKind) => one && kind === 'tank' ? Math.min(cw / 60, ch / 30) / 0.75 : Math.min(cw / 34, ch / (one ? 31 : 27))
  ctx.font = '600 12px "Barlow Condensed", "Arial Narrow", sans-serif'; ctx.textBaseline = 'middle'
  lines.forEach((row, ri) => {
    const y0 = top + ri * ch
    if (ri % 2) { ctx.fillStyle = 'rgba(90,70,40,.07)'; ctx.fillRect(x0, y0, r.width - x0, ch) }
    if (labW) { ctx.fillStyle = '#4a3c28'; ctx.fillText((one ? `${row.label} · ${row.olive ? 'olive' : 'khaki'}` : row.label).toUpperCase(), x0 + 8, y0 + ch / 2) }
    for (let c = 0; c < cols; c++) {
      const cc = row.olive ? c + 4 : c, face = FACES[cc % 4], side = cc < 4 ? 'khaki' : 'olive', { P, g } = pals[palRow(row.i)][cc]
      ctx.save(); ctx.translate(x0 + labW + c * cw + cw / 2, y0 + ch * 0.84)
      drawPose(ctx, row.kind, kit, face, side, P, g, zOf(row.kind), t, cc, ch)
      ctx.restore()
    }
  })
  if (one) return
  // team divider
  ctx.strokeStyle = 'rgba(60,44,20,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + labW + 4 * cw, 0); ctx.lineTo(x0 + labW + 4 * cw, r.height); ctx.stroke()
}
