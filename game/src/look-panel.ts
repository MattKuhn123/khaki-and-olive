// The look half of the unit lab (it was the figure lab): sliders that tune how the toy soldiers
// look, and a sheet that draws a unit's figure in every pose and facing. It draws with the
// game's own figure code (render/figures.ts) and edits the same LOOK object (data/look.ts) the
// game reads, so what you see here is what ships.
import { LOOK, type GearColors, type IconMark, type IconShape, type Kit, type PartFix, type Shared, type TeamColors, type UnitIcon } from './data/look'
import { bodyOf, handOf, STATS, type Hand } from './data/stats'
import { GEAR, HATS, HULLS, PACKS, TURRETS } from './data/gear'
import * as F from './render/figures'
import type { FigKind, Grime, Pal, PartName, View } from './render/figures'

type Obj = Record<string, any>
export const ARMY = '*army' // the roster entry for the look every soldier shares
const DEFAULT = JSON.parse(JSON.stringify(LOOK)) as typeof LOOK
const kits = LOOK.kits as Record<string, Kit>
const icons = LOOK.icons as Record<string, UnitIcon>
const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o))

// ---------------- saved tinkering ----------------
const STORE = 'kao-lab-look' // the figure lab's key, so earlier tinkering carries over
// copy saved values onto LOOK, keeping each setting's type; a kit's 'own' list is replaced whole
function merge(dst: Obj, src: Obj, def: Obj) {
  for (const k in def) {
    const v = src?.[k]; if (v == null) continue
    if (k === 'own') { dst.own = {}; for (const o in v) if (typeof (LOOK as Obj)[o] === 'number') dst.own[o] = Number(v[o]) }
    else if (k === 'parts') { dst.parts = {}; for (const o in v) { dst.parts[o] = { x: Number(v[o].x) || 0, y: Number(v[o].y) || 0, r: Number(v[o].r) || 0 }; if (Number(v[o].len) > 0) dst.parts[o].len = Number(v[o].len) } }
    else if (typeof def[k] === 'object') merge(dst[k], v, def[k])
    else dst[k] = typeof def[k] === 'number' ? Number(v) : typeof def[k] === 'boolean' ? !!v : String(v)
  }
}
function assign(src: Obj) {
  merge(LOOK as Obj, src, DEFAULT as Obj)
  // new units' own gear: start from the plain rifleman kit shape, then take the saved values
  for (const k in kits) if (!(k in DEFAULT.kits)) delete kits[k]
  for (const k in src?.kits ?? {}) if (!(k in DEFAULT.kits)) { kits[k] = clone(DEFAULT.kits.rifle); merge(kits[k], src.kits[k], DEFAULT.kits.rifle) }
  // map icons: replaced whole, keeping only known shapes
  for (const k in icons) delete icons[k]
  for (const k in src?.icons ?? {}) {
    const v = src.icons[k], letter = String(v?.letter ?? '').slice(0, 2)
    if (!SHAPES.some(([s]) => s === v?.shape)) continue
    // older saves had only a letter: a letter means the 'letter' mark, else the body's mark
    const mark = MARKS.some(([m]) => m === v.mark) ? v.mark : letter ? 'letter' : F.bodyIcon(k).mark
    icons[k] = { shape: v.shape, mark, letter }
  }
}
export function loadLook(alive: (id: string) => boolean) {
  try { const s = localStorage.getItem(STORE); if (s) assign(JSON.parse(s)) } catch (_) { /* private mode: start from the game's look */ }
  for (const k in kits) if (!(k in DEFAULT.kits) && !alive(k)) delete kits[k]
  for (const k in icons) if (!alive(k)) delete icons[k]
}
export function saveLook() { try { localStorage.setItem(STORE, JSON.stringify(LOOK)) } catch (_) { /* */ } }
export function resetLook() { assign(DEFAULT) }
export const hasOwnKit = (id: string) => id in kits
export function dropKit(id: string) { if (!(id in DEFAULT.kits)) delete kits[id]; delete icons[id] }
// a unit's body changed: keep its gear, but give it a weapon style its new body can carry
export function fitKit(id: string) {
  const k = kits[id], h = handOf(id)
  if (k && h && !gunsFor(h).some(([g]) => g === k.gun)) k.gun = (DEFAULT.kits as Record<string, Kit>)[h]?.gun ?? ''
}

// only what differs from the game, nested like LOOK; a new unit's own gear comes in full
function diffOf(cur: Obj, def: Obj): Obj {
  const out: Obj = {}
  for (const k in def) {
    if (k === 'own' || k === 'parts') { if (JSON.stringify(cur[k]) !== JSON.stringify(def[k])) out[k] = clone(cur[k]) }
    else if (typeof def[k] === 'object') { const d = diffOf(cur[k], def[k]); if (Object.keys(d).length) out[k] = d }
    else if (cur[k] !== def[k]) out[k] = cur[k]
  }
  return out
}
export function lookDiff(): Obj {
  const d = diffOf(LOOK as Obj, DEFAULT as Obj)
  for (const k in kits) if (!(k in DEFAULT.kits)) (d.kits ??= {})[k] = { new: true, ...clone(kits[k]) }
  // icons count as changed only where they differ from the game's own (some units ship with one)
  if (JSON.stringify(icons) !== JSON.stringify(DEFAULT.icons)) d.icons = clone(icons)
  return d
}
export const countLook = (o: Obj): number => Object.entries(o).reduce((n, [k, v]) => n + (v?.new ? 1 : k === 'icons' ? Object.keys(v).filter(u => JSON.stringify(v[u]) !== JSON.stringify(DEFAULT.icons[u])).length + Object.keys(DEFAULT.icons).filter(u => !(u in v)).length : k === 'own' || k === 'parts' ? Object.keys(v).length : v && typeof v === 'object' ? countLook(v) : 1), 0)
// does this roster entry hold look changes?
export function lookChanged(id: string) {
  const d = lookDiff()
  if (id === ARMY) return Object.keys(d).some(x => x !== 'kits' && x !== 'tank' && x !== 'tankSize' && x !== 'tankOwn' && x !== 'icons')
  if (d.icons && JSON.stringify(icons[id]) !== JSON.stringify(DEFAULT.icons[id])) return true
  if (bodyOf(id) === 'tank') return !!(id in LOOK.tankOwn ? d.tankOwn?.[id] : d.tank || d.tankSize)
  return !!d.kits?.[id]
}

// ---------------- the controls ----------------
type Num = { t: 'num'; path: string[]; label: string; min: number; max: number; step: number; repaint?: boolean }
type Sel = { t: 'sel'; path: string[]; label: string; opts: [string, string][] }
type Chk = { t: 'chk'; path: string[]; label: string }
type Own = { t: 'own'; kit: string; key: Shared; label: string; min: number; max: number; step: number }
type Ctl = Num | Sel | Chk | Own | { t: 'h'; label: string; note?: string } | { t: 'sub'; label: string } | { t: 'icon' } | { t: 'colors' } | { t: 'btn'; label: string; run: () => void } | { t: 'posing' }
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
type Soldier = Hand
// the weapon menu: every gear piece made for this soldier (the flamer picks his tanks, his wand is fixed)
// headgear and pack menus: every hat and pack in data/gear.ts
const hatOpts = (): [string, string][] => Object.entries(HATS).map(([k, g]) => [k, g.name])
const packOpts = (): [string, string][] => Object.entries(PACKS).map(([k, g]) => [k, g.name])
const gunsFor = (h: Soldier): [string, string][] => Object.entries(GEAR).filter(([, g]) => g.fits === h && g.on === (h === 'flame' ? 'back' : 'hands')).map(([k, g]) => [k, g.name])
const BODY_NAME: Record<Hand, string> = { rifle: 'Rifleman', mg: 'Machine gunner', bazooka: 'Bazooka', flame: 'Flamer', engineer: 'Engineer', sword: 'Swordsman', pike: 'Pikeman', bow: 'Archer', lance: 'Rider', sabre: 'Light rider', ram: 'Battering ram', catapult: 'Catapult', firepot: 'Fire-pot thrower', pick: 'Sapper' }
const COLORS: [keyof TeamColors, string][] = [['col', 'Body'], ['deep', 'Shade'], ['light', 'Light'], ['ink', 'Outline'], ['tread', 'Treads']]

const GEAR_COLORS: [keyof GearColors, string][] = [['helmet', 'Helmet'], ['gun', 'Weapon'], ['straps', 'Straps'], ['pack', 'Pack']]

const MARKS: [IconMark, string][] = [['none', 'Nothing'], ['rifle', 'Rifle'], ['rifles', 'Crossed rifles'], ['mgun', 'Machine gun'], ['bazooka', 'Bazooka'], ['rocket', 'Rocket launcher'], ['flamer', 'Flamethrower'],
  ['tank', 'Tank'], ['truck', 'Truck'], ['mortar', 'Mortar'], ['grenade', 'Grenade'], ['helmet', 'Helmet'], ['shovel', 'Shovel'], ['dot', 'Dot'], ['dots', 'Three dots'], ['ring', 'Ring'], ['bar', 'Bar'], ['flame', 'Flame'], ['gun', 'Gun hub'], ['star', 'Star'],
  ['knife', 'Knife'], ['plus', 'Plus'], ['chevron', 'Chevrons'], ['bolt', 'Lightning bolt'], ['crosshair', 'Crosshair'], ['skull', 'Skull'], ['letter', 'Letters…']]
const SHAPES: [IconShape, string][] = [['circle', 'Circle'], ['square', 'Square'], ['triangle', 'Triangle'], ['diamond', 'Diamond'], ['pill', 'Pill (tank)'], ['hexagon', 'Hexagon'], ['star', 'Star'], ['cross', 'Cross']]
const ICON_CTLS: Ctl[] = [{ t: 'h', label: 'Map icon', note: 'How this unit shows on the map when zoomed out.' }, { t: 'icon' }]
function controls(id: string, rebuild: () => void): Ctl[] {
  const c = unitControls(id, rebuild)
  if (id === ARMY) return c
  // the map icon goes just before Finish, or last
  const at = c.findIndex(x => x.t === 'h' && x.label === 'Finish')
  return at < 0 ? [...c, ...ICON_CTLS] : [...c.slice(0, at), ...ICON_CTLS, ...c.slice(at)]
}
function unitControls(id: string, rebuild: () => void): Ctl[] {
  if (id === ARMY) return [
    { t: 'h', label: 'Shape and finish', note: 'Every soldier, unless a unit has its own.' },
    ...SHARED.map(([k, l, a, b, st]) => num(k, l, a, b, st)),
    { t: 'h', label: 'Plastic' },
    num('colorDrift', 'Shade differences', 0, 0.4, 0.01, true), num('dirtDrift', 'Dusty plastic', 0, 0.6, 0.01, true),
    { t: 'h', label: 'Light and shade', note: 'Players see this unless they turn Lighting off.' },
    num('shade', 'Dark side', 0, 0.8, 0.02), num('sunlit', 'Sunny side', 0, 0.8, 0.02), num('edge', 'Bold edge', 0, 2.5, 0.1),
    { t: 'h', label: 'Team colors' }, { t: 'colors' },
    { t: 'h', label: 'Motion' },
    num('meltTime', 'Melt time (s)', 0.3, 5, 0.1),
    { t: 'h', label: 'Map view (game)' },
    num('figureZoom', 'Figures from zoom', 1, 4, 0.1), num('iconSize', 'Icon size', 3, 12, 0.5),
    { t: 'chk', path: ['iconPuddles'], label: 'Puddles in icon view' }, { t: 'chk', path: ['iconHelmets'], label: 'Helmets in icon view' },
  ]
  const body = handOf(id) ?? 'rifle'
  if (bodyOf(id) === 'tank') {
    const own = id in LOOK.tankOwn, T = own ? `tankOwn.${id}` : 'tank', Z = own ? `tankOwn.${id}.size` : 'tankSize'
    return [
    { t: 'h', label: 'Hull', note: !own && Object.keys(STATS.units).filter(k => bodyOf(k) === 'tank' && !(k in LOOK.tankOwn)).length > 1 ? 'Every tank without its own look shares this one.' : '' },
    ...(Object.keys(HULLS).length > 1 ? [{ t: 'sel' as const, path: [...T.split('.'), 'hull'], label: 'Hull shape', opts: Object.entries(HULLS).map(([k, g]): [string, string] => [k, g.name]) }] : []),
    num(Z, 'Tank size', 0.7, 1.8, 0.05), num(`${T}.hullHeight`, 'Hull height', 0.5, 1.6, 0.05), num(`${T}.wheels`, 'Road wheels', 3, 8, 1), { t: 'chk', path: [...T.split('.'), 'skirts'], label: 'Armor skirts (modern)' },
    { t: 'h', label: 'Turret' },
    { t: 'sel', path: [...T.split('.'), 'turret'], label: 'Turret shape', opts: Object.entries(TURRETS).map(([k, g]): [string, string] => [k, g.name]) },
    num(`${T}.turretSize`, 'Turret size', 0.6, 1.5, 0.05), { t: 'chk', path: [...T.split('.'), 'hatch'], label: "Commander's hatch" }, { t: 'chk', path: [...T.split('.'), 'turretMg'], label: 'Machine gun on the roof' }, { t: 'chk', path: [...T.split('.'), 'smoke'], label: 'Smoke launchers (modern)' },
    { t: 'h', label: 'Gun' }, num(`${T}.barrelLength`, 'Barrel length', 0.5, 1.6, 0.05), num(`${T}.barrelThick`, 'Barrel thickness', 0.5, 2, 0.05),
    ]
  }
  // a new unit wears its body's gear until it gets its own
  if (!(id in kits)) return [
    { t: 'h', label: 'Gear', note: `Wears the ${BODY_NAME[body]}'s gear and poses, so changing that changes this one too. Dragging a part on the big figure gives it its own.` },
    { t: 'btn', label: 'Give it its own gear', run: () => { kits[id] = clone(kits[body]); rebuild() } },
  ]
  const k = 'kits.' + id, P = (f: string) => ['kits', id, f]
  return [
    { t: 'h', label: 'Body and pose', note: 'Drag a part on the big figure: the round handle moves it, the small one turns it. Each pose and facing is posed on its own; facing left mirrors facing right. Every soldier has the same bones; faint ones are hidden behind the body until you move them.' },
    { t: 'posing' },
    { t: 'sub', label: 'Whole body' },
    num(k + '.lean', 'Lean forward (degrees)', -10, 25, 1), num(k + '.stride', 'Stance width', 0.6, 1.6, 0.05),
    ...SHARED.slice(0, 4).map(([key, label, min, max, step]): Own => ({ t: 'own', kit: id, key, label, min, max, step })),
    { t: 'h', label: 'Gear', note: id in DEFAULT.kits ? '' : 'Its own gear, separate from the other units.' },
    { t: 'sel', path: P('hat'), label: 'Headgear', opts: hatOpts() }, { t: 'sel', path: P('pack'), label: 'On the back', opts: packOpts() },
    { t: 'chk', path: P('canteen'), label: 'Canteen' }, { t: 'chk', path: P('pouches'), label: 'Belt pouches' },
    { t: 'chk', path: P('bandolier'), label: 'Bandolier' }, { t: 'chk', path: P('crossbelts'), label: 'Cross belts (Napoleonic)' },
    { t: 'chk', path: P('radio'), label: 'Field radio' },
    { t: 'chk', path: P('plates'), label: 'Plate carrier vest (modern)' }, { t: 'chk', path: P('kneepads'), label: 'Knee pads (modern)' },
    { t: 'h', label: 'Weapon' },
    { t: 'sel', path: P('gun'), label: 'Style', opts: gunsFor(body) },
    num(k + '.gunLength', 'Length', 0.6, 1.5, 0.05), num(k + '.gunThick', 'Thickness', 0.6, 1.6, 0.05),
    ...(body === 'rifle' ? [{ t: 'chk', path: P('bayonet'), label: 'Bayonet' } as Chk] : []),
    { t: 'h', label: 'Finish', note: 'Its own, or the same as the Army look.' },
    ...SHARED.slice(4).map(([key, label, min, max, step]): Own => ({ t: 'own', kit: id, key, label, min, max, step })),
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
  box.innerHTML = ''; poseBox = null
  const rebuild = () => { buildLook(box, id, changed); changed(true) }
  let sec: HTMLElement = box
  for (const c of controls(id, rebuild)) {
    if (c.t === 'h') {
      // each heading opens a section that folds away; which ones are open is remembered
      const d = document.createElement('details'), sm = document.createElement('summary'), skey = 'kao-units-fold-' + c.label
      sm.innerHTML = `<h2>${esc(c.label)}</h2>`; d.appendChild(sm); d.className = 'sec'
      let closed = false; try { closed = localStorage.getItem(skey) === '0' } catch (_) { /* */ }
      d.open = !closed; d.addEventListener('toggle', () => { try { localStorage.setItem(skey, d.open ? '1' : '0') } catch (_) { /* */ } })
      box.appendChild(d); sec = d
      if (c.note) { const p = document.createElement('p'); p.className = 'note'; p.textContent = c.note; sec.appendChild(p) }
      continue
    }
    if (c.t === 'sub') { const h = document.createElement('h3'); h.textContent = c.label; sec.appendChild(h); continue }
    if (c.t === 'colors') { sec.appendChild(colorBox(changed)); continue }
    if (c.t === 'icon') { sec.appendChild(iconBox(id, changed)); continue }
    if (c.t === 'posing') { const pb = document.createElement('div'); pb.className = 'posebox'; sec.appendChild(pb); poseBox = { el: pb, id, changed }; renderPoseBox(); continue }
    if (c.t === 'btn') { const b = document.createElement('button'); b.type = 'button'; b.className = 'inline'; b.textContent = c.label; b.addEventListener('click', c.run); sec.appendChild(b); continue }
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
      paint(); sec.appendChild(row); continue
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
    mark(); sec.appendChild(row)
  }
}
// the Map icon section: the outer shape, the mark inside (a picture or letters), and a preview
function iconBox(id: string, changed: (repaint?: boolean) => void) {
  const box = document.createElement('div'); box.className = 'iconbox'
  const cur = () => F.iconOf(id), body = F.bodyIcon(id)
  const set = (v: Partial<UnitIcon>) => {
    const n = { ...cur(), ...v }
    if (n.mark !== 'letter') n.letter = ''
    if (n.shape === body.shape && n.mark === body.mark) delete icons[id]; else icons[id] = n
    paint(); changed()
  }
  const sid = 'lk-' + uid++, mid = 'lk-' + uid++, tid = 'lk-' + uid++
  box.innerHTML = `<canvas class="iconprev" width="260" height="64" aria-label="This unit's map icon, khaki and olive"></canvas>
    <div class="srow sel"><label class="sl" for="${sid}">Shape</label><select id="${sid}"></select></div>
    <div class="srow sel"><label class="sl" for="${mid}">Inside it</label><select id="${mid}"></select></div>
    <div class="srow sel lt"><label class="sl" for="${tid}">Letters (1 or 2)</label><input type="text" id="${tid}" maxlength="2" placeholder="e.g. RF"></div>`
  const [ssel, msel] = box.querySelectorAll('select'), txt = box.querySelector('input')!, cv = box.querySelector('canvas')!, lrow = box.querySelector<HTMLElement>('.lt')!
  const fill = (sel: HTMLSelectElement, list: [string, string][], mine: string) => { for (const [v, l] of list) { const o = document.createElement('option'); o.value = v; o.textContent = l + (v === mine ? ' (its body\'s)' : ''); sel.appendChild(o) } }
  fill(ssel, SHAPES, body.shape); fill(msel, MARKS, body.mark)
  ssel.value = cur().shape; msel.value = cur().mark; txt.value = cur().letter
  ssel.addEventListener('change', () => set({ shape: ssel.value as IconShape }))
  msel.addEventListener('change', () => { set({ mark: msel.value as IconMark, letter: txt.value.trim().slice(0, 2) }); if (msel.value === 'letter') txt.focus() })
  txt.addEventListener('input', () => set({ mark: 'letter', letter: txt.value.trim().slice(0, 2) }))
  const pk = F.variedPal('khaki'), po = F.variedPal('olive')
  function paint() {
    const dpr = Math.min(2, devicePixelRatio || 1); cv.width = 260 * dpr; cv.height = 64 * dpr
    const ctx = cv.getContext('2d')!; F.setCtx(ctx); ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#d6bf8e'; ctx.fillRect(0, 0, 260, 64)
    const faces = [Math.PI, Math.PI / 2, 0]
    faces.forEach((f, i) => {
      for (const [P, side, x] of [[pk, 'khaki', 26 + i * 38], [po, 'olive', 158 + i * 38]] as const) { ctx.save(); ctx.translate(x, 32); F.glyph(id, f, f, P, side, cur().shape === 'pill' ? 10 : 13, 1); ctx.restore() }
    })
    const [r1, r2] = box.querySelectorAll('.srow'), c = cur()
    r1.classList.toggle('changed', c.shape !== body.shape); r2.classList.toggle('changed', c.mark !== body.mark)
    lrow.hidden = c.mark !== 'letter'
  }
  paint()
  return box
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
    for (const [c, label] of GEAR_COLORS) {
      const id = `g-${side}-${c}`, now = LOOK.gearColors[side], def = DEFAULT.gearColors[side]
      const l = document.createElement('label'); l.className = 'crow' + (now[c] !== def[c] ? ' changed' : ''); l.htmlFor = id
      l.innerHTML = `<input type="color" id="${id}" value="${now[c]}"><span>${label}</span>`
      g.appendChild(l)
      const inp = l.querySelector('input')!
      inp.addEventListener('input', () => { now[c] = inp.value; l.classList.toggle('changed', now[c] !== def[c]); changed(true) })
    }
    cbox.appendChild(g)
  }
  return cbox
}

// ---------------- the pose sheet ----------------
// The Army look shows every game soldier, one pose per row, khaki then olive across. A unit
// shows its own figure big on a turntable beside its poses, khaki and olive on rows of their own.
type RowKind = FigKind | 'mgProne' | 'bazookaFire' | 'flameFire' | 'tank' | 'death' | 'icon'
const ARMY_ROWS: { kind: RowKind; label: string }[] = [
  { kind: 'rifle', label: 'Rifleman' }, { kind: 'rifleAim', label: 'Rifle firing' },
  { kind: 'mg', label: 'Gunner' }, { kind: 'mgProne', label: 'Gunner firing' },
  { kind: 'bazooka', label: 'Bazooka' }, { kind: 'flame', label: 'Flamer' },
  { kind: 'engineer', label: 'Engineer' }, { kind: 'engineerWork', label: 'Engineer working' },
  { kind: 'tank', label: 'Tank' }, { kind: 'death', label: 'Falling, melting' }, { kind: 'icon', label: 'Map icons' },
]
const BODY_ROWS: Record<Hand | 'tank', { kind: RowKind; label: string }[]> = {
  rifle: [{ kind: 'rifle', label: 'Walking' }, { kind: 'rifleAim', label: 'Firing' }],
  mg: [{ kind: 'mg', label: 'Walking' }, { kind: 'mgProne', label: 'Firing' }],
  bazooka: [{ kind: 'bazooka', label: 'Walking' }, { kind: 'bazookaFire', label: 'Firing' }], flame: [{ kind: 'flame', label: 'Walking' }, { kind: 'flameFire', label: 'Firing' }], tank: [{ kind: 'tank', label: 'Driving' }],
  engineer: [{ kind: 'engineer', label: 'Walking' }, { kind: 'engineerWork', label: 'Working' }],
  // sculpted by packs (data/sculpts.ts), shown as they stand
  sword: [{ kind: 'sword', label: 'Standing' }], pike: [{ kind: 'pike', label: 'Standing' }], bow: [{ kind: 'bow', label: 'Standing' }], lance: [{ kind: 'lance', label: 'Standing' }], sabre: [{ kind: 'sabre', label: 'Standing' }], ram: [{ kind: 'ram', label: 'Standing' }], catapult: [{ kind: 'catapult', label: 'Standing' }], firepot: [{ kind: 'firepot', label: 'Standing' }], pick: [{ kind: 'pick', label: 'Standing' }],
}
const FACES = [0, Math.PI, Math.PI / 2, -Math.PI / 2] // right, left, toward you, away

// ---------------- posing: drag a part's handles on the big figure ----------------
type Pose = 'walk' | 'fire'
export const posing = { on: false, pose: 'walk' as Pose, view: 'side' as View, part: 'weapon' as PartName }
// the bodies with a separate firing pose (the others fire as they stand)
// every soldier has a firing pose (the engineer's is working); the bazooka and flamer fire as they stand until posed
export const hasFirePose = (id: string) => bodyOf(id) !== 'tank'
function poseKind(id: string): { kind: FigKind; fire: boolean; prone: boolean } {
  const b = handOf(id) ?? 'rifle', fire = posing.pose === 'fire' && hasFirePose(id)
  return { kind: fire && b === 'rifle' ? 'rifleAim' : fire && b === 'engineer' ? 'engineerWork' : b, fire, prone: fire && F.stanceOf(id).fire === 'prone' }
}
type Handle = { key: string; m: DOMMatrix; px: number; py: number }
let hero: { id: string; parts: Handle[] } | null = null
let poseBox: { el: HTMLElement; id: string; changed: (repaint?: boolean) => void } | null = null
const KNOB = 7 // figure units from a part's pivot to its turn handle
const nameOfPart = (p: string) => {
  if (p === 'head') return 'Head'
  if (p === 'weapon') return 'Weapon'
  if (p === 'torso') return 'Torso'
  const side = posing.view === 'side', one = p.endsWith('1'), what = p.slice(0, -1)
  return `${side ? (one ? 'Near' : 'Far') : (one ? 'Left' : 'Right')} ${what === 'shin' ? 'shin' : what}`
}
const partOf = (key: string) => key.split('.')[2] as PartName
const fixOf = (id: string, key: string): PartFix => kits[id]?.parts[key] ?? kits[handOf(id) ?? '']?.parts[key] ?? { x: 0, y: 0, r: 0 }
// where a part's two handles sit, in canvas pixels
function handlePts(id: string, h: Handle) {
  const f = fixOf(id, h.key), cx = h.px + f.x, cy = h.py + f.y, a = (f.r * Math.PI) / 180
  const c = h.m.transformPoint(new DOMPoint(cx, cy)), k = h.m.transformPoint(new DOMPoint(cx + Math.cos(a) * KNOB, cy + Math.sin(a) * KNOB))
  return { c, k }
}
function drawHandles(ctx: CanvasRenderingContext2D, dpr: number) {
  if (!hero) return
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0)
  // the chosen part gets full handles; the others a small dot to click
  for (const h of [...hero.parts].sort((a, b) => Number(partOf(a.key) === posing.part) - Number(partOf(b.key) === posing.part))) {
    const { c, k } = handlePts(hero.id, h), on = partOf(h.key) === posing.part
    if (!on) { ctx.fillStyle = 'rgba(255,248,230,.85)'; ctx.strokeStyle = '#4a3c28'; ctx.lineWidth = 1.2 * dpr; ctx.beginPath(); ctx.arc(c.x, c.y, 4 * dpr, 0, 7); ctx.fill(); ctx.stroke(); continue }
    ctx.globalAlpha = 1
    ctx.strokeStyle = on ? '#e27a3b' : '#4a3c28'; ctx.lineWidth = 1.5 * dpr
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(k.x, k.y); ctx.stroke()
    ctx.fillStyle = on ? '#e27a3b' : '#fff8e6'; ctx.beginPath(); ctx.arc(c.x, c.y, (on ? 7 : 5.5) * dpr, 0, 7); ctx.fill(); ctx.stroke()
    ctx.fillStyle = on ? '#fff8e6' : '#e27a3b'; ctx.beginPath(); ctx.arc(k.x, k.y, 4 * dpr, 0, 7); ctx.fill(); ctx.stroke()
    if (on) { ctx.font = `600 ${12 * dpr}px "Barlow Condensed", sans-serif`; ctx.fillStyle = '#231f12'; ctx.textBaseline = 'bottom'; ctx.fillText(nameOfPart(partOf(h.key)), c.x + 9 * dpr, c.y - 6 * dpr) }
  }
  ctx.restore()
}
// set a part's fix; posing a new unit that wears its body's gear gives it its own kit first
function setFix(id: string, key: string, f: PartFix) {
  if (!(id in kits)) kits[id] = clone(kits[handOf(id) ?? 'rifle'])
  const v: PartFix = { x: Math.round(f.x * 10) / 10, y: Math.round(f.y * 10) / 10, r: Math.round(f.r) }
  if (f.len != null && Math.abs(f.len - 1) > 0.001) v.len = Math.round(f.len * 100) / 100
  if (!v.x && !v.y && !v.r && v.len == null) delete kits[id].parts[key]; else kits[id].parts[key] = v
}
// pointer drags on the sheet canvas; changed() runs after each move
export function attachPosing(canvas: HTMLCanvasElement, changed: () => void) {
  let drag: { h: Handle; mode: 'move' | 'turn'; dx: number; dy: number; da: number } | null = null
  const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(), d = canvas.width / r.width; return { x: (e.clientX - r.left) * d, y: (e.clientY - r.top) * d, d } }
  canvas.addEventListener('pointerdown', e => {
    if (!posing.on || !hero) return
    const p = at(e); let best: { h: Handle; mode: 'move' | 'turn'; dist: number } | null = null
    // the chosen part's handles win; otherwise the nearest other part's dot picks it and moves it
    const mine = hero.parts.filter(h => partOf(h.key) === posing.part)
    for (const h of mine) {
      const { c, k } = handlePts(hero.id, h)
      for (const [pt, mode] of [[k, 'turn'], [c, 'move']] as const) { const dist = Math.hypot(pt.x - p.x, pt.y - p.y); if (dist < 14 * p.d && (!best || dist < best.dist)) best = { h, mode, dist } }
    }
    if (!best) for (const h of hero.parts) {
      const { c } = handlePts(hero.id, h), dist = Math.hypot(c.x - p.x, c.y - p.y)
      if (dist < 12 * p.d && (!best || dist < best.dist)) best = { h, mode: 'move', dist }
    }
    if (!best) return
    e.preventDefault(); canvas.setPointerCapture(e.pointerId)
    const f = fixOf(hero.id, best.h.key), local = best.h.m.inverse().transformPoint(new DOMPoint(p.x, p.y))
    const cx = best.h.px + f.x, cy = best.h.py + f.y
    drag = { h: best.h, mode: best.mode, dx: local.x - cx, dy: local.y - cy, da: (Math.atan2(local.y - cy, local.x - cx) * 180) / Math.PI - f.r }
    posing.part = partOf(best.h.key); renderPoseBox()
  })
  canvas.addEventListener('pointermove', e => {
    if (!drag || !hero) return
    const p = at(e), local = drag.h.m.inverse().transformPoint(new DOMPoint(p.x, p.y)), f = { ...fixOf(hero.id, drag.h.key) }
    if (drag.mode === 'move') { f.x = local.x - drag.dx - drag.h.px; f.y = local.y - drag.dy - drag.h.py }
    else { let a = (Math.atan2(local.y - drag.h.py - f.y, local.x - drag.h.px - f.x) * 180) / Math.PI - drag.da; a = ((a + 540) % 360) - 180; f.r = a }
    setFix(hero.id, drag.h.key, f); renderPoseBox(); changed()
  })
  const end = () => { drag = null }
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end)
}
// the same bones for every soldier, listed in this order
const PART_ORDER: PartName[] = ['head', 'torso', 'weapon', 'arm1', 'arm2', 'leg1', 'shin1', 'leg2', 'shin2']
// the Posing section of the Look tab: pose and facing, the part, and its numbers
function renderPoseBox() {
  if (!poseBox) return
  const { el, id, changed } = poseBox
  // keep focus on a slider being dragged: only rebuild when the shape changes
  const parts = (hero?.id === id ? hero.parts.map(h => partOf(h.key)) : []).filter((p, i, a) => a.indexOf(p) === i).sort((a, b) => PART_ORDER.indexOf(a) - PART_ORDER.indexOf(b))
  if (!parts.includes(posing.part) && parts.length) posing.part = parts.includes('weapon') ? 'weapon' : parts[0]
  const sig = [id, posing.pose, posing.view, posing.part, parts.join()].join('|')
  if (el.dataset.sig !== sig) {
    el.dataset.sig = sig; el.innerHTML = ''
    const chips = (label: string, opts: [string, string][], cur: string, set: (v: string) => void) => {
      const row = document.createElement('div'); row.className = 'chips'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', label)
      for (const [v, l] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.setAttribute('aria-pressed', String(v === cur)); b.addEventListener('click', () => { set(v); renderPoseBox() }); row.appendChild(b) }
      el.appendChild(row)
    }
    if (hasFirePose(id)) chips('Pose', [['walk', 'Standing'], ['fire', 'Firing']], posing.pose, v => { posing.pose = v as Pose })
    if (hasFirePose(id) && bodyOf(id) !== 'tank') {
      // the body shape of this pose; "usual" follows the weapon (rifle kneels to fire, MG lies down...)
      const row = document.createElement('div'); row.className = 'srow sel'; const sid = 'lk-' + uid++, pose = posing.pose
      row.innerHTML = `<label class="sl" for="${sid}">Body in this pose</label><select id="${sid}"></select>`
      const sel = row.querySelector('select')!, def = F.handStance(handOf(id) ?? 'rifle')
      for (const [v, l] of [['stand', 'Standing'], ['kneel', 'Kneeling'], ['prone', 'Lying down']]) { const o = document.createElement('option'); o.value = v; o.textContent = l; o.selected = v === F.stanceOf(id)[pose]; sel.appendChild(o) }
      sel.addEventListener('change', () => {
        const u = STATS.units[id], now = { walk: u.stance?.walk ?? def.walk, fire: u.stance?.fire ?? def.fire }
        now[pose] = sel.value as 'stand' | 'kneel' | 'prone'
        if (now.walk === def.walk && now.fire === def.fire) delete u.stance; else u.stance = now
        changed()
      })
      el.appendChild(row)
    }
    chips('Facing', [['side', 'Right'], ['front', 'Toward'], ['back', 'Away']], posing.view, v => { posing.view = v as View })
    chips('Part', parts.map(p => [p, nameOfPart(p)]), posing.part, v => { posing.part = v as PartName })
    const key = `${hasFirePose(id) ? posing.pose : 'walk'}.${posing.view}.${posing.part}`
    const rows: [keyof PartFix, string, number, number, number][] = [['x', 'Move across', -12, 12, 0.1], ['y', 'Move up and down', -12, 12, 0.1], ['r', 'Turn (degrees)', -180, 180, 1]]
    if (posing.part !== 'head' && posing.part !== 'weapon' && posing.part !== 'torso') rows.push(['len', 'Length', 0.3, 2.5, 0.05])
    for (const [f, label, min, max, step] of rows) {
      const row = document.createElement('div'); row.className = 'srow'; row.dataset.f = f
      const cid = 'lk-' + uid++
      row.innerHTML = `<label class="sl" for="${cid}">${label}</label><span class="sv"></span><input type="range" id="${cid}" min="${min}" max="${max}" step="${step}">`
      row.querySelector('input')!.addEventListener('input', e => { const v = { ...fixOf(id, key) }; v[f] = Number((e.target as HTMLInputElement).value); setFix(id, key, v); paintPoseBox(); changed() })
      el.appendChild(row)
    }
    const btns = document.createElement('div'); btns.className = 'btns'
    const b1 = document.createElement('button'); b1.type = 'button'; b1.textContent = 'Reset part'; b1.addEventListener('click', () => { setFix(id, key, { x: 0, y: 0, r: 0 }); paintPoseBox(); changed() })
    const b2 = document.createElement('button'); b2.type = 'button'; b2.textContent = 'Reset this pose'
    b2.addEventListener('click', () => { const pre = key.split('.').slice(0, 2).join('.') + '.'; if (id in kits) for (const k in kits[id].parts) if (k.startsWith(pre)) delete kits[id].parts[k]; paintPoseBox(); changed() })
    const b3 = document.createElement('button'); b3.type = 'button'; b3.textContent = 'Reset all poses'
    b3.title = 'Every pose and facing of this unit back to the plain sculpt: no posed parts, its weapon\'s usual stance'
    b3.addEventListener('click', () => { if (id in kits) kits[id].parts = {}; delete STATS.units[id]?.stance; el.dataset.sig = ''; renderPoseBox(); changed() })
    btns.append(b1, b2, b3); el.appendChild(btns)
    el.dataset.key = key
  }
  paintPoseBox()
}
function paintPoseBox() {
  if (!poseBox) return
  const { el, id } = poseBox, key = el.dataset.key; if (!key) return
  const f = fixOf(id, key)
  for (const row of el.querySelectorAll<HTMLElement>('.srow[data-f]')) {
    const k = row.dataset.f as keyof PartFix, inp = row.querySelector('input')!, base = k === 'len' ? 1 : 0, v = f[k] ?? base
    if (document.activeElement !== inp) inp.value = String(v)
    row.querySelector('.sv')!.textContent = k === 'r' ? String(v) : v.toFixed(k === 'len' ? 2 : 1)
    row.classList.toggle('changed', v !== base)
  }
}
// for checks: the chosen part's move and turn handles, in page pixels
export function handlesOf(canvas: HTMLCanvasElement) {
  const h = hero?.parts.find(p => partOf(p.key) === posing.part); if (!h || !hero) return null
  const r = canvas.getBoundingClientRect(), d = canvas.width / r.width, { c, k } = handlePts(hero.id, h)
  return { move: [r.left + c.x / d, r.top + c.y / d], turn: [r.left + k.x / d, r.top + k.y / d] }
}
// the frame loop calls this so the part list follows the figure just drawn
export function refreshPosing() { if (poseBox && !poseBox.el.isConnected) poseBox = null; if (poseBox && hero?.id === poseBox.id) renderPoseBox() }
const COLS = 8
let pals: { P: Pal; g: Grime }[][] = []
export function newShades() { pals = ARMY_ROWS.map(() => Array.from({ length: COLS + 1 }, (_, c) => ({ P: F.dressed(F.variedPal(c < 4 || c === COLS ? 'khaki' : 'olive')), g: F.makeGrime() }))) }
newShades()
const puddleN = Array.from({ length: 9 }, () => 0.75 + Math.random() * 0.45)

// one figure in one pose and facing, feet at the current origin; z = pixels per game unit; kit = whose gear
function drawPose(ctx: CanvasRenderingContext2D, kind: RowKind, kit: string | undefined, face: number, side: 'khaki' | 'olive', P: Pal, g: Grime, z: number, t: number, c: number, cellH: number) {
  if (kind === 'icon') {
    ctx.translate(0, -cellH * 0.28); const kinds = ['rifle', 'mg', 'bazooka', 'tank']
    F.glyph(kinds[c % 4], face, face + Math.sin(t) * 0.6, P, side, LOOK.iconSize, 1); return
  }
  if (kind === 'tank') {
    const k = z * LOOK.tankSize * F.tankSizeOf(kit ?? '') * 0.75; ctx.translate(0, -cellH * 0.12); ctx.scale(k, k)
    const kick = Math.max(0, 1 - ((t + c * 0.3) % 2.4) * 4) * LOOK.recoil
    ctx.translate(-Math.cos(face) * kick * 1.6, -Math.sin(face) * kick * 0.8)
    F.tankArrow(face, P); F.drawTank(face, face, P, t * 20, kick, 0, F.tankLookOf(kit ?? '')); return
  }
  const fk: FigKind = kind === 'death' ? (c % 4 === 3 ? 'mg' : 'rifle') : kind === 'mgProne' ? 'mg' : kind === 'bazookaFire' ? 'bazooka' : kind === 'flameFire' ? 'flame' : kind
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
  const firing = kind === 'rifleAim' || kind === 'mgProne' || kind === 'bazookaFire' || kind === 'flameFire'
  const kick = firing ? Math.max(0, 1 - ((t * (kind === 'mgProne' ? 6 : 1.2) + c * 0.2) % 1) * 5) : 0
  const kb = 1.4 * F.lk(kk, 'recoil')
  ctx.translate(-Math.cos(face) * kick * kb, -Math.sin(face) * kick * kb * 0.5)
  const vw = F.viewFor(face)
  ctx.scale(F.lk(kk, 'bodyWidth') * (vw.flip ? -1 : 1), F.lk(kk, 'bodyHeight'))
  F.figure(fk, vw.view, kind === 'mgProne' || kind === 'bazookaFire' || kind === 'flameFire', P, false, (kind === 'flame' && Math.sin(t * 9) > 0) || kind === 'flameFire', g, kit)
}

export function drawSheet(sheet: HTMLCanvasElement, id: string, t: number) {
  const r = sheet.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
  if (!r.width || !r.height) return
  if (sheet.width !== Math.round(r.width * dpr) || sheet.height !== Math.round(r.height * dpr)) { sheet.width = Math.round(r.width * dpr); sheet.height = Math.round(r.height * dpr) }
  const ctx = sheet.getContext('2d')!; F.setCtx(ctx)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#d6bf8e'; ctx.fillRect(0, 0, r.width, r.height)
  const one = id !== ARMY, kit = one ? id : undefined
  const rows = one ? BODY_ROWS[handOf(id) ?? 'tank'] : ARMY_ROWS
  const palRow = (i: number) => (one ? Math.max(0, ARMY_ROWS.findIndex(a => a.kind === rows[i].kind)) : i)
  // the big figure: a tank turns a quarter every 1.4 s; a soldier stands still in the chosen pose and facing, ready to pose
  let x0 = 0
  hero = null
  if (one) {
    const heroW = Math.min(r.width * 0.4, r.height * 1.05); x0 = heroW
    ctx.fillStyle = 'rgba(90,70,40,.1)'; ctx.fillRect(0, 0, heroW, r.height)
    const { P, g } = pals[palRow(0)][COLS]
    if (bodyOf(id) === 'tank') {
      const face = [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(t / 1.4) % 4], z = Math.min(heroW / 72, r.height / 40) / 0.75
      ctx.save(); ctx.translate(heroW / 2, r.height * 0.7); drawPose(ctx, 'tank', kit, face, 'khaki', P, g, z, t, 0, r.height); ctx.restore()
    } else {
      const { kind, fire, prone } = poseKind(id), face = posing.view === 'side' ? 0 : posing.view === 'front' ? Math.PI / 2 : -Math.PI / 2
      const z = (prone ? Math.min(heroW / 34, r.height / 24) : Math.min(heroW / 28, r.height / 33)) * Math.min(1.3, F.lk(id, 'figureSize')) / 1.15
      ctx.save(); ctx.translate(heroW / 2 + (prone && posing.view === 'side' ? 0 : -z), r.height * 0.9); ctx.scale(z, z)
      ctx.fillStyle = 'rgba(70,48,18,.3)'; ctx.beginPath(); ctx.ellipse(2.5, 0.8, prone ? 12 : 8.5, 3.2, 0, 0, 7); ctx.fill()
      ctx.scale(F.lk(id, 'bodyWidth'), F.lk(id, 'bodyHeight'))
      F.logParts(); F.showHiddenParts(posing.on); F.figure(kind, posing.view, fire, P, false, kind === 'flame', g, id); F.showHiddenParts(false); hero = { id, parts: F.takeParts() }
      ctx.restore()
      if (posing.on) drawHandles(ctx, dpr)
    }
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
