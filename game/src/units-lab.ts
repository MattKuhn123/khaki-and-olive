// The unit lab: every unit in the game as a recipe of building blocks (body, weapon and how
// it fires, numbers, traits, call-in). Make a new unit, change one, or take one out of a
// mission's call-in, then watch it fight with the real sim and renderer. Changes stay in this
// browser until "Copy settings" sends them to Claude.
import { guardSliders } from './lab-touch'
import { bodyOf, STATS, type Body, type Family, type SpecialRow, type UnitRow, type Weapon } from './data/stats'
import { MISSIONS } from './missions'
import type { MissionDef } from './missions/types'
import { Renderer } from './render/renderer'
import * as F from './render/figures'
import { DT, Sim } from './sim/sim'
import type { Side } from './sim/types'

const $ = (id: string) => document.getElementById(id)!
type Obj = Record<string, any>
const T = STATS as unknown as { units: Record<string, UnitRow>; weapons: Record<string, Weapon>; specials: Record<string, SpecialRow> }
const DEFAULT = JSON.parse(JSON.stringify({ units: T.units, weapons: T.weapons, specials: T.specials })) as typeof T
const ROSTER0: Record<string, string[] | null> = Object.fromEntries(MISSIONS.map(m => [m.id, m.specials ? [...m.specials] : null]))
const rosterOf = (m: MissionDef) => m.specials ?? Object.keys(T.specials)
const isNew = (id: string) => !(id in DEFAULT.units)

// ---------------- the building blocks ----------------
const BODIES: [Body, string][] = [['rifle', 'Rifleman (kneels to fire)'], ['mg', 'Machine gunner (lies down to fire)'], ['bazooka', 'Bazooka man (kneels with a tube)'], ['flame', 'Flamer (tanks on the back)'], ['tank', 'Tank']]
const FAMILIES: [Family, string][] = [['bullet', 'Aimed shots'], ['burst', 'Machine-gun bursts (pin men down)'], ['rocket', 'Rockets (blast, great vs tanks)'], ['flame', 'Flame cone (never misses, ignores cover)'], ['shell', 'Tank shells (blast where they land)']]
const GAME_WEAPON: Record<string, string> = { rifle: 'Rifle', mg: 'Machine gun', bazooka: 'Bazooka rocket', cannon: 'Tank cannon', flame: 'Flamethrower' }
// a starting weapon for each family: the game's own weapon of that family
const FAMILY_BASE: Record<Family, string> = { bullet: 'rifle', burst: 'mg', rocket: 'bazooka', flame: 'flame', shell: 'cannon' }
// which numbers each family uses, with slider ranges
const WFIELDS: [keyof Weapon, string, number, number, number, Family[]][] = [
  ['range', 'Range', 20, 420, 5, ['bullet', 'burst', 'rocket', 'flame', 'shell']],
  ['cooldown', 'Seconds between shots', 0.1, 10, 0.05, ['bullet', 'burst', 'rocket', 'flame', 'shell']],
  ['damage', 'Damage per hit', 1, 400, 1, ['bullet', 'burst', 'rocket', 'flame', 'shell']],
  ['vsArmor', 'Damage x vs tanks', 0, 2, 0.01, ['bullet', 'burst', 'rocket', 'flame', 'shell']],
  ['accuracy', 'Accuracy up close', 0, 1, 0.01, ['bullet', 'burst', 'rocket', 'shell']],
  ['falloff', 'Accuracy lost at max range', 0, 1, 0.01, ['bullet', 'burst', 'rocket', 'shell']],
  ['suppress', 'Pinning per hit', 0, 1, 0.01, ['bullet', 'burst', 'flame']],
  ['burst', 'Rounds per burst', 1, 12, 1, ['burst']],
  ['burstGap', 'Seconds between rounds', 0.02, 0.5, 0.01, ['burst']],
  ['vsSoftAccuracy', 'Accuracy x vs men', 0, 1, 0.01, ['rocket']],
  ['splash', 'Blast radius', 0, 80, 1, ['rocket', 'shell']],
  ['splashDamage', 'Blast damage', 0, 250, 1, ['rocket', 'shell']],
]
const UFIELDS: [keyof UnitRow, string, number, number, number][] = [
  ['hp', 'Health', 20, 1500, 5], ['speed', 'Speed', 5, 60, 1], ['sight', 'Sight', 80, 420, 5], ['size', 'Body size', 3, 24, 1], ['profile', 'How easy to hit', 0.3, 2, 0.05],
]

// ---------------- saved tinkering ----------------
const STORE = 'kao-units-lab'
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null'); if (!s) return
    for (const t of ['units', 'weapons', 'specials'] as const) {
      for (const k in s[t] ?? {}) (T[t] as Obj)[k] = s[t][k]
      for (const k in T[t]) if (!(k in (DEFAULT as Obj)[t]) && !(k in (s[t] ?? {}))) delete (T[t] as Obj)[k]
    }
    for (const m of MISSIONS) if (s.rosters && m.id in s.rosters) m.specials = s.rosters[m.id] ?? undefined
  } catch (_) { /* private mode: start from the game */ }
}
function save() { try { localStorage.setItem(STORE, JSON.stringify({ ...T, rosters: Object.fromEntries(MISSIONS.map(m => [m.id, m.specials ?? null])) })) } catch (_) { /* */ } }
function reset() {
  for (const t of ['units', 'weapons', 'specials'] as const) {
    for (const k in T[t]) delete (T[t] as Obj)[k]
    Object.assign(T[t], JSON.parse(JSON.stringify((DEFAULT as Obj)[t])))
  }
  for (const m of MISSIONS) m.specials = ROSTER0[m.id] ? [...ROSTER0[m.id]!] : undefined
}
load()

// only what differs from the game: new units, weapons and specials in full, changed fields otherwise
function diff() {
  const out: Obj = {}
  for (const t of ['units', 'weapons', 'specials'] as const) {
    const cur = T[t] as Obj, def = (DEFAULT as Obj)[t]
    for (const k in cur) {
      if (!(k in def)) { (out[t] ??= {})[k] = { new: true, ...cur[k] }; continue }
      const d: Obj = {}
      for (const f of new Set([...Object.keys(cur[k]), ...Object.keys(def[k])])) if (JSON.stringify(cur[k][f]) !== JSON.stringify(def[k][f])) d[f] = cur[k][f] ?? null
      if (Object.keys(d).length) (out[t] ??= {})[k] = d
    }
  }
  for (const m of MISSIONS) if (JSON.stringify(m.specials ?? null) !== JSON.stringify(ROSTER0[m.id])) (out.callIn ??= {})[m.name] = rosterOf(m)
  return out
}
const count = (d: Obj) => Object.values(d).reduce((n: number, v: any) => n + Object.keys(v).length, 0)
function changed() {
  const n = count(diff())
  $('changed').textContent = n ? `${n} unit${n > 1 ? 's' : ''}, weapon${n > 1 ? 's' : ''} or lists changed from the game` : 'Same as the game'
  save()
}

// ---------------- roster: one card per unit ----------------
let sel = 'rifle'
const nameOf = (id: string) => T.units[id]?.name ?? id
function buildRoster() {
  const box = $('roster'); box.innerHTML = ''
  for (const id of Object.keys(T.units)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ucard'; b.setAttribute('aria-pressed', String(id === sel))
    const sp = T.specials[id], inCall = MISSIONS.some(m => rosterOf(m).includes(id))
    const tag = isNew(id) ? 'new' : id === 'rifle' ? 'endless' : sp ? (inCall ? 'call-in' : 'not in call-in') : 'mission only'
    b.innerHTML = `<b></b><span class="ut ${isNew(id) ? 'new' : ''}">${tag}</span>`
    b.querySelector('b')!.textContent = nameOf(id)
    b.addEventListener('click', () => { sel = id; buildRoster(); buildEditor(); newFight() })
    box.appendChild(b)
  }
}
let newN = 1
$('add').addEventListener('click', () => {
  while (`new${newN}` in T.units) newN++
  const id = `new${newN}`, base = T.units[sel]
  T.units[id] = { ...JSON.parse(JSON.stringify(base)), name: `New unit ${newN}` }
  T.specials[id] = { label: `New unit ${newN}`, short: `New ${newN}`, beats: 'new!', men: [id, id], pool: 2, cooldown: 40, firstReady: 0 }
  // missions that list their call-ins get it added; the rest already offer every special
  for (const m of MISSIONS) if (m.specials && !m.specials.includes(id)) m.specials = [...m.specials, id]
  sel = id; buildRoster(); buildEditor(); newFight(); changed()
})

// ---------------- the editor for one unit ----------------
let uid = 0
const fmt = (v: number, step: number) => (step >= 1 ? String(Math.round(v)) : v.toFixed(step < 0.01 ? 3 : 2))
function h(box: HTMLElement, text: string, note = '') { const e = document.createElement('h2'); e.textContent = text; box.appendChild(e); if (note) { const p = document.createElement('p'); p.className = 'note'; p.textContent = note; box.appendChild(p) } }
function slider(box: HTMLElement, label: string, get: () => number, set: (v: number) => void, min: number, max: number, step: number, def?: number) {
  const id = 'c' + uid++, row = document.createElement('div'); row.className = 'srow'
  row.innerHTML = `<label class="sl" for="${id}"></label><span class="sv"></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}">`
  row.querySelector('label')!.textContent = label
  const inp = row.querySelector('input')!, paint = () => { row.querySelector('.sv')!.textContent = fmt(get(), step); row.classList.toggle('changed', def != null && get() !== def) }
  inp.value = String(get()); paint()
  inp.addEventListener('input', () => { set(Number(inp.value)); paint(); changed() })
  box.appendChild(row)
}
function text(box: HTMLElement, label: string, get: () => string, set: (v: string) => void, after?: () => void) {
  const id = 'c' + uid++, row = document.createElement('div'); row.className = 'srow sel'
  row.innerHTML = `<label class="sl" for="${id}"></label><input type="text" id="${id}" maxlength="24">`
  row.querySelector('label')!.textContent = label
  const inp = row.querySelector('input')!; inp.value = get()
  inp.addEventListener('input', () => { set(inp.value.trim() || get()); changed() })
  if (after) inp.addEventListener('change', after)
  box.appendChild(row)
}
function select(box: HTMLElement, label: string, opts: [string, string][], get: () => string, set: (v: string) => void) {
  const id = 'c' + uid++, row = document.createElement('div'); row.className = 'srow sel'
  row.innerHTML = `<label class="sl" for="${id}"></label><select id="${id}"></select>`
  row.querySelector('label')!.textContent = label
  const s = row.querySelector('select')!
  for (const [v, l] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = l; o.selected = v === get(); s.appendChild(o) }
  s.addEventListener('change', () => { set(s.value); changed() })
  box.appendChild(row)
}
function check(box: HTMLElement, label: string, get: () => boolean, set: (v: boolean) => void, disabled = false) {
  const id = 'c' + uid++, row = document.createElement('div'); row.className = 'srow check'
  row.innerHTML = `<input type="checkbox" id="${id}"><label for="${id}"></label>`
  row.querySelector('label')!.textContent = label
  const inp = row.querySelector('input')!; inp.checked = get(); inp.disabled = disabled
  inp.addEventListener('change', () => { set(inp.checked); changed() })
  box.appendChild(row)
}
const weaponName = (w: string) => GAME_WEAPON[w] ?? `${nameOf(Object.keys(T.units).find(k => T.units[k].weapon === w) ?? w)}'s weapon`
const carriers = (w: string) => Object.keys(T.units).filter(k => T.units[k].weapon === w)

function buildEditor() {
  const box = $('editor'); box.innerHTML = ''
  const id = sel, u = T.units[id], du = DEFAULT.units[id] as UnitRow | undefined
  // --- who
  h(box, 'Unit')
  text(box, 'Name', () => u.name, v => {
    // a new unit's call-in names follow its name until you change them yourself
    const sp = T.specials[id], short = (n: string) => n.split(' ')[0].slice(0, 9)
    if (isNew(id) && sp) { if (sp.label === u.name) sp.label = v; if (sp.short === short(u.name) || /^New \d+$/.test(sp.short)) sp.short = short(v) }
    u.name = v
  }, () => { buildRoster(); buildEditor(); buildFoes() })
  select(box, 'Body (sculpt, pose and map icon)', BODIES, () => u.body, v => {
    const wasTank = u.body === 'tank'; u.body = v as Body; u.armor = v === 'tank' ? 'armor' : 'soft'
    if (wasTank !== (v === 'tank')) u.size = v === 'tank' ? 16 : 5
    buildEditor(); newFight()
  })
  for (const [f, label, min, max, step] of UFIELDS) slider(box, label, () => u[f] as number, v => { (u as Obj)[f] = v }, min, max, step, du?.[f] as number | undefined)
  check(box, 'Throws grenades at tanks that come close', () => !!u.grenades, v => { if (v) u.grenades = true; else delete u.grenades })

  // --- weapon
  const W = T.weapons[u.weapon], shared = carriers(u.weapon).filter(k => k !== id)
  h(box, 'Weapon', shared.length ? `Also carried by ${shared.map(nameOf).join(', ')}: changes here change theirs too.` : '')
  const opts: [string, string][] = Object.keys(T.weapons).map(w => [w, weaponName(w)])
  opts.push(['+new', '+ Its own new weapon'])
  select(box, 'Carries', opts, () => u.weapon, v => {
    if (v === '+new') { let w = `${id}Gun`, i = 2; while (w in T.weapons) w = `${id}Gun${i++}`; T.weapons[w] = JSON.parse(JSON.stringify(W)); u.weapon = w }
    else u.weapon = v
    buildEditor(); newFight()
  })
  select(box, 'How it fires', FAMILIES, () => W.fires, v => {
    // fill in the numbers the new family uses from the game's weapon of that family
    const base = DEFAULT.weapons[FAMILY_BASE[v as Family]]
    W.fires = v as Family
    for (const [f, , , , , fams] of WFIELDS) if (fams.includes(W.fires) && (W as Obj)[f] == null) (W as Obj)[f] = (base as Obj)[f]
    if (base.setup && W.setup == null) W.setup = true
    buildEditor(); newFight()
  })
  const dw = DEFAULT.weapons[u.weapon] as Obj | undefined
  for (const [f, label, min, max, step, fams] of WFIELDS) if (fams.includes(W.fires)) slider(box, label, () => (W as Obj)[f] ?? 0, v => { (W as Obj)[f] = v }, min, max, step, dw?.[f])
  if (W.fires !== 'flame') check(box, 'Stops to fire, even when attacking', () => !!W.setup, v => { if (v) W.setup = true; else delete W.setup })

  // --- call-in
  if (id === 'rifle') { h(box, 'Call-in', 'Riflemen are the endless rifle squads. They always stay in.') }
  else {
    const sp = T.specials[id]
    h(box, 'Call-in', sp ? '' : 'This unit only shows up where a mission puts it (olive garrisons, paratroopers).')
    if (sp) {
      for (const m of MISSIONS) check(box, `Can be called in on ${m.name}`, () => rosterOf(m).includes(id), v => { const r = rosterOf(m).filter(k => k !== id); m.specials = v ? [...r, id] : r; buildRoster() })
      text(box, 'Button name', () => sp.short, v => { sp.short = v })
      text(box, 'Squad name', () => sp.label, v => { sp.label = v })
      text(box, 'Hint on the button', () => sp.beats, v => { sp.beats = v })
      const ds = DEFAULT.specials[id] as SpecialRow | undefined
      slider(box, 'Men per call', () => sp.men.length, v => { sp.men = Array(v).fill(id) }, 1, 6, 1, ds?.men.length)
      slider(box, 'Calls per mission', () => sp.pool, v => { sp.pool = v }, 1, 9, 1, ds?.pool)
      slider(box, 'Wait after a call (s)', () => sp.cooldown, v => { sp.cooldown = v }, 5, 180, 1, ds?.cooldown)
      slider(box, 'First ready after (s)', () => sp.firstReady, v => { sp.firstReady = v }, 0, 180, 1, ds?.firstReady)
    }
  }
  if (isNew(id)) {
    const del = document.createElement('button'); del.type = 'button'; del.className = 'danger'; del.textContent = 'Delete this unit'
    del.addEventListener('click', () => {
      const w = u.weapon
      delete T.units[id]; delete T.specials[id]
      if (!(w in DEFAULT.weapons) && !carriers(w).length) delete T.weapons[w]
      for (const m of MISSIONS) if (m.specials) m.specials = m.specials.filter(k => k !== id)
      sel = 'rifle'; buildRoster(); buildEditor(); newFight(); changed()
    })
    box.appendChild(del)
  } else { const p = document.createElement('p'); p.className = 'note'; p.textContent = id === 'rifle' ? '' : 'Game units can be taken out of the call-in but not deleted: missions use them for olive too.'; box.appendChild(p) }
}

// ---------------- turntable: the unit's figure, turning ----------------
const tt = $('turn') as HTMLCanvasElement, tctx = tt.getContext('2d')!
const ttP = F.variedPal('khaki'), ttG = F.makeGrime()
function drawTurn(t: number) {
  const r = tt.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
  if (tt.width !== Math.round(r.width * dpr) || tt.height !== Math.round(r.height * dpr)) { tt.width = Math.round(r.width * dpr); tt.height = Math.round(r.height * dpr) }
  tctx.setTransform(dpr, 0, 0, dpr, 0, 0); tctx.fillStyle = '#d6bf8e'; tctx.fillRect(0, 0, r.width, r.height)
  F.setCtx(tctx)
  const body = bodyOf(sel), face = [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(t / 1.2) % 4]
  tctx.save(); tctx.translate(r.width / 2, r.height * (body === 'tank' ? 0.66 : 0.88))
  if (body === 'tank') { const k = r.height / 42; tctx.scale(k, k); F.drawTank(face, face, ttP, t * 20, 0) }
  else {
    const k = r.height / 30 * F.lk(sel, 'figureSize') / 1.15; tctx.scale(k, k)
    const vw = F.viewFor(face); tctx.scale(F.lk(sel, 'bodyWidth') * (vw.flip ? -1 : 1), F.lk(sel, 'bodyHeight'))
    F.figure(body as F.FigKind, vw.view, false, ttP, false, false, ttG, sel)
  }
  tctx.restore()
}

// ---------------- fights ----------------
const W0 = 640, H0 = 380, LIMIT = 150
function arena(): MissionDef {
  return {
    id: 'unit-lab', number: 0, name: 'Unit lab', sub: '', biome: 'Desert', pitch: '', size: { w: W0, h: H0 }, mapSeed: 3, obstacles: [], points: [],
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
}
// a unit fights as the squad it is called in as (or two of it), against each call-in squad and a rifle squad
const squadOf = (id: string) => T.specials[id]?.men.slice() ?? [id, id]
function foes(): [string, string, string[]][] {
  const out: [string, string, string[]][] = [['rifle', 'Rifle squad (4)', ['rifle', 'rifle', 'rifle', 'rifle']]]
  for (const k of Object.keys(T.specials)) out.push([k, T.specials[k].label, squadOf(k)])
  return out
}
let foe = 'rifle'
function buildFoes() {
  const s = $('foe') as HTMLSelectElement; s.innerHTML = ''
  for (const [k, l] of foes()) { const o = document.createElement('option'); o.value = k; o.textContent = `vs ${l}`; o.selected = k === foe; s.appendChild(o) }
  if (!foes().some(([k]) => k === foe)) { foe = 'rifle'; s.value = 'rifle' }
}
$('foe').addEventListener('change', e => { foe = (e.target as HTMLSelectElement).value; newFight() })
function setup(mine: string[], theirs: string[], seed: number, swap: boolean, live = false) {
  const sim = new Sim(arena(), { seed, events: live, noRifles: true })
  const col = (n: number, x: number) => Array.from({ length: n }, (_, i) => ({ x, y: H0 / 2 + (i - (n - 1) / 2) * 40 }))
  const [ls, rs]: Side[] = swap ? ['olive', 'khaki'] : ['khaki', 'olive']
  const left = swap ? theirs : mine, right = swap ? mine : theirs
  const A = sim.makeSquad(ls, ls === 'khaki' ? 'special' : 'olive', 'Left', 'A', col(left.length, 90), left, ls === 'olive' ? { ai: 'assault' } : {})
  const B = sim.makeSquad(rs, rs === 'khaki' ? 'special' : 'olive', 'Right', 'B', col(right.length, 550), right, rs === 'olive' ? { ai: 'assault' } : {})
  A.posture = B.posture = 'aggressive'; sim.issue(A, 'attack', 550, H0 / 2, true); sim.issue(B, 'attack', 90, H0 / 2, true)
  return sim
}
const cv = $('arena') as HTMLCanvasElement
const rend = new Renderer(cv); rend.hud = false; rend.forceFigures = true
let sim: Sim, overAt = 0
function newFight() {
  buildFoes()
  sim = setup(squadOf(sel), foes().find(([k]) => k === foe)![2], (Math.random() * 1e9) | 0, false, true)
  rend.setSim(sim); rend.view.zoom = 1; rend.centerOn(W0 / 2, H0 / 2); overAt = 0
  $('verdict').textContent = ''; $('stagetag').textContent = `${nameOf(sel)} (khaki) vs ${foes().find(([k]) => k === foe)![1]} (olive)`
}
$('again').addEventListener('click', newFight)
new ResizeObserver(() => { rend.resize(); rend.view.zoom = 1; rend.centerOn(W0 / 2, H0 / 2) }).observe(cv)

// matchups: 10 fights against each opponent, half of them with the ends of the map swapped
let running = 0
$('match').addEventListener('click', () => {
  const my = ++running, btn = $('match') as HTMLButtonElement, out = $('matchups'); btn.disabled = true; out.innerHTML = ''
  const list = foes(), N = 10, mine = squadOf(sel); let fi = 0
  const step = () => {
    if (my !== running) return
    const [, label, theirs] = list[fi]; let win = 0, lose = 0
    for (let i = 0; i < N; i++) {
      const swap = i % 2 === 1, s = setup(mine, theirs, 2000 + i * 7919, swap)
      while (!s.over && s.t < LIMIT) s.tick()
      if (s.over) { if (s.over.result === 'win') win++; else lose++ } // your unit is always khaki; swap only changes which end it starts at
    }
    const row = document.createElement('div'); row.className = 'mrow'
    const pct = Math.round((win / N) * 100)
    row.innerHTML = `<span></span><span class="bar"><i style="width:${pct}%"></i></span><b>${pct}%</b>`
    row.querySelector('span')!.textContent = `vs ${label}`
    row.title = `${win} won, ${lose} lost, ${N - win - lose} ran out the clock`
    out.appendChild(row)
    fi++; btn.textContent = `Fighting ${fi} of ${list.length}…`
    if (fi < list.length) setTimeout(step, 0)
    else { btn.disabled = false; btn.textContent = 'Run matchups' }
  }
  setTimeout(step, 0)
})

function verdict(s: Sim) {
  const k = s.units.filter(u => u.alive && u.side === 'khaki').length, o = s.units.filter(u => u.alive && u.side === 'olive').length
  if (!k || !o) return `${o ? 'Olive' : 'Khaki'} wins in ${Math.round(s.t)} s, ${o || k} left standing`
  return ''
}
let last = performance.now(), acc = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (!document.hidden) { acc += dt; let n = 0; while (acc >= DT && n < 20) { if (!sim.over) sim.tick(DT); acc -= DT; n++ } if (n >= 20) acc = 0 }
  for (const ev of sim.drainEvents()) if (ev.e !== 'radio' && ev.e !== 'banner' && ev.e !== 'end') rend.apply(ev, () => {})
  rend.step(dt); rend.render({ squads: [], all: false }, null)
  if (!overAt) { const v = verdict(sim); if (v) { overAt = now; $('verdict').textContent = v } } else if (now - overAt > 4000) newFight()
  drawTurn(now / 1000)
  requestAnimationFrame(frame)
}

// ---------------- copy / reset ----------------
$('copy').addEventListener('click', async () => {
  const text = 'Unit lab (changes from the game):\n' + JSON.stringify(diff(), null, 2)
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => { reset(); sel = 'rifle'; foe = 'rifle'; buildRoster(); buildEditor(); newFight(); changed(); $('copied').textContent = '' })

buildRoster(); buildEditor(); newFight(); changed()
requestAnimationFrame(frame)
guardSliders()
;(window as any).__units = { T, diff, MISSIONS }
