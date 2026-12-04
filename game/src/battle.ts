// The battle lab: pick two armies, watch them fight with the real sim and renderer, and
// tune every fight number in the stats file with sliders. The sliders edit the same STATS
// object the game reads, so a fight here plays exactly as it would in the game.
import { audioInit, sfx } from './audio/audio'
import { guardSliders } from './lab-touch'
import { STATS, type PowerId, type UnitKind } from './data/stats'
import type { MissionDef } from './missions/types'
import type { ObstacleSpec } from './missions/types'
import { Renderer } from './render/renderer'
import { DT, Sim } from './sim/sim'
import type { Side } from './sim/types'

const $ = (id: string) => document.getElementById(id)!
const KINDS = Object.keys(STATS.units) as UnitKind[]
const DEFAULT = JSON.parse(JSON.stringify(STATS))

// ---------------- which numbers get sliders ----------------
const FIELD: Record<string, string> = {
  hp: 'Health', speed: 'Speed', sight: 'Sight', profile: 'How easy to hit', size: 'Body size',
  range: 'Range', cooldown: 'Seconds between shots', damage: 'Damage', vsArmor: 'Damage x vs tanks', accuracy: 'Accuracy up close',
  falloff: 'Accuracy lost at max range', suppress: 'Pinning per hit', burst: 'Rounds per burst', burstGap: 'Seconds between rounds',
  vsSoftAccuracy: 'Accuracy x vs men', splash: 'Blast radius', splashDamage: 'Blast damage', setup: 'Stops to fire',
  coverHard: 'Hit chance x behind hard cover', coverScrub: 'Hit chance x in scrub', movingShooter: 'Hit chance x while walking',
  movingTarget: 'Hit chance x vs a walking target', suppressedAccuracy: 'Accuracy lost when pinned', pinnedAt: 'Pinned at',
  suppressionRecovery: 'Pinning wears off per second', blastPush: 'Blast shove', friendlyFire: 'Friendly fire',
  flameCone: 'Flame cone (radians)', rocketSpeed: 'Rocket speed', width: 'Stray: how close it passes', reach: 'Stray: x range it flies on',
  chance: 'Hit chance per man passed', still: 'Standing still', scrub: 'In scrub', smoke: 'In smoke', lyingLow: 'Lying low in cover', tank: 'Tanks',
}
const WEAPON_NAME: Record<string, string> = { rifle: 'Weapon: rifle', mg: 'Weapon: machine gun', bazooka: 'Weapon: bazooka rocket', cannon: 'Weapon: tank cannon', flame: 'Weapon: flame' }
type Row = { path: string[]; label: string }
type Group = { title: string; rows: Row[] }
function groups(): Group[] {
  const g: Group[] = []
  for (const k of KINDS) g.push({ title: `Soldier: ${STATS.units[k].name.toLowerCase()}`.replace('Soldier: tank', 'Vehicle: tank'), rows: ['hp', 'speed', 'sight', 'profile', 'size'].map(f => ({ path: ['units', k, f], label: FIELD[f] })) })
  for (const w of Object.keys(STATS.weapons)) g.push({ title: WEAPON_NAME[w] ?? w, rows: Object.keys((STATS.weapons as any)[w]).filter(f => typeof (STATS.weapons as any)[w][f] !== 'string').map(f => ({ path: ['weapons', w, f], label: FIELD[f] ?? f })) })
  g.push({ title: 'Grenades (riflemen vs tanks)', rows: (['range', 'cooldown', 'damage', 'chance'] as const).map(f => ({ path: ['grenade', f], label: f === 'chance' ? 'Chance it lands on the tank' : FIELD[f] })) })
  g.push({ title: 'Combat rules', rows: ['coverHard', 'coverScrub', 'movingShooter', 'movingTarget', 'suppressedAccuracy', 'pinnedAt', 'suppressionRecovery', 'blastPush', 'flameCone', 'rocketSpeed', 'friendlyFire'].map(f => ({ path: [f], label: FIELD[f] })) })
  g.push({ title: 'Stray bullets', rows: ['width', 'reach', 'chance'].map(f => ({ path: ['stray', f], label: FIELD[f] })) })
  const pw = (k: string, fields: [string, string][]) => fields.map(([f, label]) => ({ path: ['powers', k, f], label }))
  g.push({ title: 'Power: artillery', rows: pw('arty', [['shells', 'Shells'], ['spread', 'Scatter (px)'], ['radius', 'Blast radius'], ['damage', 'Damage']]) })
  g.push({ title: 'Power: airstrike', rows: pw('air', [['bombs', 'Bombs'], ['radius', 'Blast radius'], ['damage', 'Damage']]) })
  g.push({ title: 'Power: napalm', rows: pw('napalm', [['burn', 'Burns for (s)'], ['radius', 'Fire radius'], ['damage', 'Damage 4x a second']]) })
  g.push({ title: 'Power: smoke', rows: pw('smoke', [['radius', 'Cloud radius'], ['duration', 'Lasts (s)']]) })
  g.push({ title: 'Power: UAV', rows: pw('uav', [['radius', 'Reveals within'], ['duration', 'Lasts (s)']]) })
  g.push({ title: 'Power: supply drop', rows: pw('supply', [['radius', 'Patches up within']]) })
  g.push({ title: 'Olive mortars', rows: [{ path: ['explosion', 'radius'], label: 'Blast radius' }, { path: ['explosion', 'damage'], label: 'Damage' }] })
  g.push({ title: 'Spotting: seen from x sight', rows: Object.keys(STATS.spotting).map(f => ({ path: ['spotting', f], label: FIELD[f] ?? f })) })
  return g
}
const get = (o: any, p: string[]) => p.reduce((a, k) => a?.[k], o)
const set = (p: string[], v: unknown) => { const o = get(STATS, p.slice(0, -1)); o[p[p.length - 1]] = v }
/** Slider range for a number: 0..1 for shares, else up to 3x the game's value. */
function range(v: number, key: string) {
  if (key === 'burst') return { min: 1, max: 12, step: 1 }
  if (v <= 1 && !['cooldown', 'burstGap', 'flameCone', 'vsArmor', 'vsSoftAccuracy', 'profile'].includes(key)) return { min: 0, max: 1, step: 0.01 }
  const max = v === 0 ? 1 : v * 3, step = max >= 300 ? 5 : max >= 30 ? 1 : max >= 3 ? 0.1 : 0.01
  return { min: 0, max: +(Math.ceil(max / step) * step).toFixed(2), step }
}
const fmt = (v: number, step: number) => (step >= 1 ? String(Math.round(v)) : v.toFixed(step < 0.1 ? 2 : 1))

// ---------------- saved tinkering ----------------
const STORE = 'kao-battle-lab'
function diff() {
  const out: Record<string, unknown> = {}
  for (const g of groups()) for (const r of g.rows) { const a = get(STATS, r.path), b = get(DEFAULT, r.path); if (a !== b) out[r.path.join('.')] = a }
  return out
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ stats: diff(), armies })) } catch (_) { /* private mode */ } }
let armies: Record<Side, Partial<Record<UnitKind, number>>> = { khaki: { mg: 2 }, olive: { bazooka: 2 } }
let dug = false
try {
  const s = JSON.parse(localStorage.getItem(STORE) || 'null')
  if (s) { for (const [p, v] of Object.entries(s.stats ?? {})) if (get(DEFAULT, p.split('.')) !== undefined) set(p.split('.'), v); if (s.armies) armies = s.armies }
} catch (_) { /* start from the game */ }

function buildSliders() {
  const box = $('sliders'); box.innerHTML = ''
  for (const g of groups()) {
    const d = document.createElement('details'); d.className = 'grp'
    const changed = g.rows.some(r => get(STATS, r.path) !== get(DEFAULT, r.path))
    d.innerHTML = `<summary>${g.title}<span class="dot"${changed ? '' : ' hidden'}>changed</span></summary>`
    const body = document.createElement('div'); body.className = 'rows'; d.appendChild(body)
    const mark = () => { (d.querySelector('.dot') as HTMLElement).hidden = !g.rows.some(r => get(STATS, r.path) !== get(DEFAULT, r.path)) }
    for (const r of g.rows) {
      const v = get(STATS, r.path), def = get(DEFAULT, r.path), id = 's-' + r.path.join('-'), key = r.path[r.path.length - 1]
      const row = document.createElement('label'); row.htmlFor = id; row.className = 'srow' + (v !== def ? ' changed' : '')
      if (typeof def === 'boolean') {
        row.classList.add('check'); row.innerHTML = `<input type="checkbox" id="${id}" ${v ? 'checked' : ''}><span class="sl">${r.label}</span>`
        const inp = row.querySelector('input')!
        inp.addEventListener('change', () => { set(r.path, inp.checked); row.classList.toggle('changed', inp.checked !== def); mark(); changedAny() })
      } else {
        const R = range(def, key)
        row.innerHTML = `<span class="sl">${r.label}</span><span class="sv">${fmt(v, R.step)}</span><input type="range" id="${id}" min="${R.min}" max="${R.max}" step="${R.step}" value="${v}">`
        const inp = row.querySelector('input')!, out = row.querySelector('.sv')!
        inp.addEventListener('input', () => { const n = Number(inp.value); set(r.path, n); out.textContent = fmt(n, R.step); row.classList.toggle('changed', n !== def); mark(); changedAny() })
      }
      body.appendChild(row)
    }
    box.appendChild(d)
  }
  changedAny()
}
function changedAny() {
  const n = Object.keys(diff()).length
  $('changed').textContent = n ? `${n} number${n > 1 ? 's' : ''} changed from the game` : 'Same numbers as the game'
  save()
}

// ---------------- armies ----------------
const NAME: Record<UnitKind, string> = { rifle: 'Riflemen', mg: 'Machine gunners', bazooka: 'Bazookas', flame: 'Flamers', tank: 'Tanks' }
const PRESETS: { label: string; k: Partial<Record<UnitKind, number>>; o: Partial<Record<UnitKind, number>> }[] = [
  { label: 'MG vs bazookas', k: { mg: 2 }, o: { bazooka: 2 } },
  { label: 'Bazookas vs tank', k: { bazooka: 2 }, o: { tank: 1 } },
  { label: 'Tank vs MG', k: { tank: 1 }, o: { mg: 2 } },
  { label: 'Grunts vs tank', k: { rifle: 6 }, o: { tank: 1 } },
  { label: 'Squad vs squad', k: { rifle: 6 }, o: { rifle: 6 } },
]
function buildArmies() {
  for (const side of ['khaki', 'olive'] as Side[]) {
    const box = $('army-' + side); box.innerHTML = ''
    for (const k of KINDS) {
      const n = armies[side][k] ?? 0, row = document.createElement('div'); row.className = 'arow'
      row.innerHTML = `<span>${NAME[k]}</span><button type="button" aria-label="Fewer ${NAME[k]}">−</button><b>${n}</b><button type="button" aria-label="More ${NAME[k]}">+</button>`
      const [minus, plus] = row.querySelectorAll('button')
      minus.addEventListener('click', () => { armies[side][k] = Math.max(0, n - 1); buildArmies(); save(); newFight() })
      plus.addEventListener('click', () => { armies[side][k] = Math.min(10, n + 1); buildArmies(); save(); newFight() })
      box.appendChild(row)
    }
  }
}
const presetBox = $('presets')
for (const p of PRESETS) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = p.label
  b.addEventListener('click', () => { armies = { khaki: { ...p.k }, olive: { ...p.o } }; buildArmies(); save(); newFight(); clearResults() })
  presetBox.appendChild(b)
}

// ---------------- the fight ----------------
const W = 640, H = 380
const POWERS = Object.keys(STATS.powers) as PowerId[]
/** live: the fight on screen never ends on its own, so you can keep dropping powers. */
function mission(live = false): MissionDef {
  const obstacles: ObstacleSpec[] = dug ? [{ k: 'bags', x: 470, y: 90, w: 10, h: 200 }] : []
  return {
    id: 'battle-lab', number: 0, name: 'Battle lab', sub: '', biome: 'Desert', pitch: '', size: { w: W, h: H }, mapSeed: 3, obstacles, points: [],
    anchors: { rally: { x: 320, y: 360 } }, terrain: { biome: 'desert', seed: 3, wadis: [], tracks: [], tape: { x: 0, y: 0, w: 0, h: 0, label: '' } },
    music: 'theme1', phoneCamera: { x: 320, y: 190 }, powers: POWERS, standardPowers: POWERS, medals: { speed: [0, 0], carnage: [0, 0, 0], thrift: [0, 0, 0] }, ribbons: [],
    briefing: { short: '', tip: '', intro: '', rules: [] },
    setup() {}, tick() {},
    checkEnd(sim) {
      if (live) return null
      const k = sim.units.some(u => u.alive && u.side === 'khaki'), o = sim.units.some(u => u.alive && u.side === 'olive')
      return !o ? 'win' : !k ? 'lose' : null
    },
    hud: () => [], endText: () => ({ title: '', text: '' }),
  }
}
const kinds = (a: Partial<Record<UnitKind, number>>) => KINDS.flatMap(k => Array(a[k] ?? 0).fill(k) as UnitKind[])
/** Set up a fight. `left` stands on the left in khaki; swap puts the olive army on the left. */
function setup(seed: number, swap = false, live = false) {
  const sim = new Sim(mission(live), { seed, events: live, noRifles: true })
  const left = kinds(armies[swap ? 'olive' : 'khaki']), right = kinds(armies[swap ? 'khaki' : 'olive'])
  const col = (list: UnitKind[], x: number, dir: number) => list.map((_, i) => {
    const per = 8, c = Math.floor(i / per), r = i % per, n = Math.min(per, list.length - c * per)
    return { x: x - dir * c * 34, y: H / 2 + (r - (n - 1) / 2) * 40 }
  })
  const lx = 90, rx = dug && !swap ? 494 : 550
  if (left.length) { const A = sim.makeSquad('khaki', 'special', 'Khaki', 'A', col(left, lx, 1), left); A.posture = 'aggressive'; sim.issue(A, 'attack', rx, H / 2, true) }
  if (right.length) { const B = sim.makeSquad('olive', 'olive', 'Olive', 'B', col(right, rx, -1), right, { ai: dug && !swap ? 'garrison' : 'assault' }); if (!(dug && !swap)) sim.issue(B, 'attack', lx, H / 2, true) }
  return sim
}

const cv = $('arena') as HTMLCanvasElement
const rend = new Renderer(cv); rend.hud = false
let sim: Sim, overAt = 0, speed = 1, paused = false, startK = false, startO = false
function newFight() {
  sim = setup((Math.random() * 1e9) | 0, false, true); sim.cp = 1e9
  startK = sim.units.some(u => u.side === 'khaki'); startO = sim.units.some(u => u.side === 'olive')
  rend.setSim(sim); rend.view.zoom = 1; rend.centerOn(W / 2, H / 2); overAt = 0 // the whole field, on any screen
  $('verdict').textContent = ''
}
$('again').addEventListener('click', newFight)
$('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('speed').textContent = `${speed}x` })
$('dug').addEventListener('change', e => { dug = (e.target as HTMLInputElement).checked; newFight(); clearResults() })
new ResizeObserver(() => { rend.resize(); rend.view.zoom = 1; rend.centerOn(W / 2, H / 2) }).observe(cv)

/** The live fight's result once one side (that had anyone) is wiped out. */
function verdict(s: Sim) {
  const k = s.units.filter(u => u.alive && u.side === 'khaki').length, o = s.units.filter(u => u.alive && u.side === 'olive').length
  if (startK && startO && (!k || !o)) return `${o ? 'Olive' : 'Khaki'} wins in ${Math.round(s.t)} s, ${o || k} left standing`
  if ((startK && !k) || (startO && !o)) return `Everyone's down after ${Math.round(s.t)} s`
  return ''
}
let last = performance.now(), acc = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (!paused && !document.hidden) {
    acc += dt * speed; let n = 0
    while (acc >= DT && n < 40) { sim.tick(DT); acc -= DT; n++ }
    if (n >= 40) acc = 0
  }
  for (const ev of sim.drainEvents()) if (ev.e !== 'radio' && ev.e !== 'banner' && ev.e !== 'end') rend.apply(ev, sound)
  rend.step(dt); rend.render({ squads: [], all: false }, null)
  if (!overAt) { const v = verdict(sim); if (v) { overAt = now; $('verdict').textContent = v } }
  requestAnimationFrame(frame)
}

// ---------------- powers: tap one, then tap the field ----------------
const POWER_NAME: [PowerId | 'mortar', string][] = [['arty', 'Artillery'], ['air', 'Airstrike'], ['napalm', 'Napalm'], ['smoke', 'Smoke'], ['uav', 'UAV'], ['para', 'Paras'], ['supply', 'Supply drop'], ['mortar', 'Olive mortars']]
let armed: PowerId | 'mortar' | null = null
let soundOn = true
function sound(kind: string, x?: number, y?: number, r?: number) { if (soundOn) sfx(kind, x == null ? 1 : 0.8, r) }
document.addEventListener('pointerdown', () => audioInit(), { once: true })
function arm(p: PowerId | 'mortar' | null) {
  armed = armed === p ? null : p
  document.querySelectorAll<HTMLElement>('#powers button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === armed)))
  $('ptip').textContent = armed ? `Tap the field to drop ${POWER_NAME.find(([k]) => k === armed)![1].toLowerCase()}` : 'Pick a power, then tap the field'
  cv.style.cursor = armed ? 'crosshair' : ''
}
for (const [k, label] of POWER_NAME) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.p = k; b.textContent = label; b.setAttribute('aria-pressed', 'false')
  b.addEventListener('click', () => arm(k)); $('powers').appendChild(b)
}
$('sound').addEventListener('click', () => { soundOn = !soundOn; $('sound').textContent = soundOn ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(soundOn)) })
cv.addEventListener('click', e => {
  if (!armed) return
  audioInit()
  const r = cv.getBoundingClientRect(), v = rend.view, x = (e.clientX - r.left - v.ox) / v.sc, y = (e.clientY - r.top - v.oy) / v.sc
  if (armed === 'mortar') { for (let j = 0; j < 5; j++) sim.shells.push({ x: x + sim.R(-80, 80), y: y + sim.R(-70, 70), land: sim.t + 1.5 + j * 1.6 }) }
  else { sim.powerReadyAt[armed] = 0; sim.cp = 1e9; sim.callPower(armed, { x, y }) } // no cooldowns or costs in the lab
  arm(null)
})

// ---------------- many fights at once ----------------
const LIMIT = 150
let running = 0
function clearResults() { $('results').hidden = true; running++ }
$('run').addEventListener('click', () => {
  const N = 20, my = ++running, res = { k: 0, o: 0, d: 0, t: 0, kLeft: 0, oLeft: 0 }
  const btn = $('run') as HTMLButtonElement; btn.disabled = true
  const k0 = kinds(armies.khaki).length, o0 = kinds(armies.olive).length
  let i = 0
  const step = () => {
    if (my !== running) { btn.disabled = false; btn.textContent = 'Run 20 fights'; return }
    // half the fights swap ends of the map, so neither colour gets the better start
    const swap = i % 2 === 1, s = setup(1000 + i * 7919, swap)
    while (!s.over && s.t < LIMIT) s.tick()
    const kSide: Side = swap ? 'olive' : 'khaki', oSide: Side = swap ? 'khaki' : 'olive'
    const leftAlive = (side: Side) => s.units.filter(u => u.alive && u.side === side).length
    if (!s.over) res.d++
    else if ((s.over.result === 'win') !== swap) { res.k++; res.t += s.t } else { res.o++; res.t += s.t }
    res.kLeft += leftAlive(kSide); res.oLeft += leftAlive(oSide)
    i++; btn.textContent = `Fighting ${i} of ${N}…`
    if (i < N) setTimeout(step, 0)
    else { btn.disabled = false; btn.textContent = 'Run 20 fights'; showResults(res, N, k0, o0) }
  }
  setTimeout(step, 0)
})
function showResults(r: { k: number; o: number; d: number; t: number; kLeft: number; oLeft: number }, N: number, k0: number, o0: number) {
  const pct = (n: number) => Math.round((n / N) * 100)
  $('bar-k').style.flexGrow = String(r.k); $('bar-d').style.flexGrow = String(r.d); $('bar-o').style.flexGrow = String(r.o)
  $('bar-k').textContent = r.k ? `Khaki ${pct(r.k)}%` : ''; $('bar-d').textContent = r.d ? `Draw ${pct(r.d)}%` : ''; $('bar-o').textContent = r.o ? `Olive ${pct(r.o)}%` : ''
  const won = r.k + r.o
  $('res-text').textContent = [
    won ? `A fight lasts ${Math.round(r.t / won)} s on average.` : 'Every fight ran out the clock.',
    `Khaki keeps ${(r.kLeft / N).toFixed(1)} of ${k0} alive, olive ${(r.oLeft / N).toFixed(1)} of ${o0}.`,
  ].join(' ')
  $('results').hidden = false
}

// ---------------- copy / reset ----------------
$('copy').addEventListener('click', async () => {
  const text = 'Battle lab stats (changes from the game):\n' + JSON.stringify(diff(), null, 2)
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => {
  for (const g of groups()) for (const r of g.rows) set(r.path, get(DEFAULT, r.path))
  buildSliders(); newFight(); clearResults(); $('copied').textContent = ''
})

buildArmies(); buildSliders(); newFight()
;(window as any).__lab = { get sim() { return sim }, STATS }
requestAnimationFrame(frame)
guardSliders()
