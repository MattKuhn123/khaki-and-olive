// The figure lab: tune how the toy soldiers look with sliders. It draws with the game's own
// figure code (render/figures.ts) and the game's own renderer, and every slider edits the
// same LOOK object (data/look.ts) the game reads, so what you see here is what ships.
import { LOOK, type TeamColors } from './data/look'
import type { UnitKind } from './data/stats'
import type { MissionDef } from './missions/types'
import { Renderer } from './render/renderer'
import * as F from './render/figures'
import type { FigKind, Grime, Pal } from './render/figures'
import { DT, Sim } from './sim/sim'

const $ = (id: string) => document.getElementById(id)!
const DEFAULT = JSON.parse(JSON.stringify(LOOK)) as typeof LOOK
type Key = keyof typeof LOOK

// ---------------- settings: load saved tinkering, apply, save ----------------
const STORE = 'kao-lab-look'
function assign(src: Partial<typeof LOOK>) {
  for (const k in DEFAULT) {
    const key = k as Key, v = (src as any)[k]
    if (v == null) continue
    if (typeof DEFAULT[key] === 'object') Object.assign(LOOK[key] as TeamColors, v)
    else (LOOK as any)[key] = Number(v)
  }
}
try { const s = localStorage.getItem(STORE); if (s) assign(JSON.parse(s)) } catch (_) { /* private mode: start from the game's look */ }
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(LOOK)) } catch (_) { /* */ } }

// ---------------- controls ----------------
const SLIDERS: [Key, string, number, number, number][] = [
  ['figureSize', 'Soldier size', 0.8, 2, 0.05],
  ['tankSize', 'Tank size', 0.7, 1.8, 0.05],
  ['headSize', 'Head size', 0.6, 1.1, 0.02],
  ['bodyWidth', 'Body width', 0.7, 1.2, 0.02],
  ['bodyHeight', 'Body height', 0.8, 1.4, 0.02],
  ['outline', 'Outline thickness', 0, 1.6, 0.05],
  ['chamfer', 'Corner cut on limbs', 0, 1, 0.05],
  ['shine', 'Shine', 0, 0.6, 0.01],
  ['grime', 'Dirt', 0, 2.5, 0.05],
  ['colorDrift', 'Shade differences', 0, 0.4, 0.01],
  ['dirtDrift', 'Dusty plastic', 0, 0.6, 0.01],
  ['recoil', 'Recoil', 0, 3, 0.1],
  ['walkBob', 'Walk hop', 0, 4, 0.1],
  ['walkSway', 'Walk sway', 0, 0.2, 0.005],
  ['meltTime', 'Melt time (s)', 0.3, 5, 0.1],
  ['figureZoom', 'Figures from zoom (game)', 1, 4, 0.1],
  ['iconPuddles', 'Puddles in icon view (0 off, 1 on)', 0, 1, 1],
  ['iconHelmets', 'Helmets in icon view (0 off, 1 on)', 0, 1, 1],
  ['iconSize', 'Icon size', 3, 12, 0.5],
]
const COLORS: [keyof TeamColors, string][] = [['col', 'Body'], ['deep', 'Shade'], ['light', 'Light'], ['ink', 'Outline'], ['tread', 'Treads']]

function fmt(v: number, step: number) { return step >= 1 ? String(v) : v.toFixed(step < 0.01 ? 3 : 2) }
function buildControls() {
  const box = $('sliders'); box.innerHTML = ''
  for (const [key, label, min, max, step] of SLIDERS) {
    const id = 's-' + key, v = LOOK[key] as number, changed = v !== DEFAULT[key]
    const row = document.createElement('label'); row.className = 'srow' + (changed ? ' changed' : ''); row.htmlFor = id
    row.innerHTML = `<span class="sl">${label}</span><span class="sv" id="v-${key}">${fmt(v, step)}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}">`
    box.appendChild(row)
    const inp = row.querySelector('input')!
    inp.addEventListener('input', () => {
      ;(LOOK as any)[key] = Number(inp.value); $('v-' + key).textContent = fmt(LOOK[key] as number, step)
      row.classList.toggle('changed', LOOK[key] !== DEFAULT[key])
      if (key === 'colorDrift' || key === 'dirtDrift') repaint()
      changedAny()
    })
  }
  const cbox = $('colors'); cbox.innerHTML = ''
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
  changedAny()
}
function diff() {
  const out: Record<string, unknown> = {}
  for (const k in DEFAULT) {
    const key = k as Key
    if (typeof DEFAULT[key] === 'object') {
      const d: Record<string, string> = {}
      for (const c in DEFAULT[key] as TeamColors) if ((LOOK[key] as any)[c] !== (DEFAULT[key] as any)[c]) d[c] = (LOOK[key] as any)[c]
      if (Object.keys(d).length) out[k] = d
    } else if (LOOK[key] !== DEFAULT[key]) out[k] = LOOK[key]
  }
  return out
}
function changedAny() {
  const d = diff(), n = Object.keys(d).length
  $('changed').textContent = n ? `${n} change${n > 1 ? 's' : ''} from the game` : 'Same as the game'
  save()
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
const sheet = $('sheet') as HTMLCanvasElement, sctx = sheet.getContext('2d')!
const ROWS: { kind: FigKind | 'mgProne' | 'tank' | 'death' | 'icon'; label: string }[] = [
  { kind: 'rifle', label: 'Rifleman' }, { kind: 'rifleAim', label: 'Rifle firing' },
  { kind: 'mg', label: 'Gunner' }, { kind: 'mgProne', label: 'Gunner firing' },
  { kind: 'bazooka', label: 'Bazooka' }, { kind: 'flame', label: 'Flamer' },
  { kind: 'tank', label: 'Tank' }, { kind: 'death', label: 'Falling, melting' }, { kind: 'icon', label: 'Map icons' },
]
const FACES = [0, Math.PI, Math.PI / 2, -Math.PI / 2] // right, left, toward you, away
const COLS = 8
let pals: { P: Pal; g: Grime }[][] = []
function repaint() { pals = ROWS.map((_, r) => Array.from({ length: COLS }, (_, c) => ({ P: F.variedPal(c < 4 ? 'khaki' : 'olive'), g: F.makeGrime(), r }))) }
repaint()
const puddleN = Array.from({ length: 9 }, () => 0.75 + Math.random() * 0.45)

function drawSheet(t: number) {
  const r = sheet.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
  if (sheet.width !== Math.round(r.width * dpr) || sheet.height !== Math.round(r.height * dpr)) { sheet.width = Math.round(r.width * dpr); sheet.height = Math.round(r.height * dpr) }
  const ctx = sctx; F.setCtx(ctx)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#d6bf8e'; ctx.fillRect(0, 0, r.width, r.height)
  const top = 30, labW = r.width < 560 ? 0 : 92, cw = (r.width - labW) / COLS, ch = (r.height - top) / ROWS.length
  const z = Math.min(cw / 34, ch / 27) // pixels per game unit, sized so the biggest sculpt fits a cell
  ctx.font = '600 12px "Barlow Condensed", "Arial Narrow", sans-serif'; ctx.textBaseline = 'middle'
  for (let ri = 0; ri < ROWS.length; ri++) {
    const row = ROWS[ri], y0 = top + ri * ch
    if (ri % 2) { ctx.fillStyle = 'rgba(90,70,40,.07)'; ctx.fillRect(0, y0, r.width, ch) }
    if (labW) { ctx.fillStyle = '#4a3c28'; ctx.fillText(row.label.toUpperCase(), 8, y0 + ch / 2) }
    for (let c = 0; c < COLS; c++) {
      const face = FACES[c % 4], side = c < 4 ? 'khaki' : 'olive', { P, g } = pals[ri][c]
      const cx = labW + c * cw + cw / 2, base = y0 + ch * 0.84
      ctx.save(); ctx.translate(cx, base)
      if (row.kind === 'icon') {
        ctx.translate(0, -ch * 0.28); const kinds: string[] = ['rifle', 'mg', 'bazooka', 'tank']
        F.glyph(kinds[c % 4], face, face + Math.sin(t) * 0.6, P, side, LOOK.iconSize, 1); ctx.restore(); continue
      }
      if (row.kind === 'tank') {
        const k = z * LOOK.tankSize * 0.75; ctx.translate(0, -ch * 0.12); ctx.scale(k, k)
        const kick = Math.max(0, 1 - ((t + c * 0.3) % 2.4) * 4) * LOOK.recoil
        ctx.translate(-Math.cos(face) * kick * 1.6, -Math.sin(face) * kick * 0.8)
        F.tankArrow(face, P); F.drawTank(face, face, P, t * 20, kick); ctx.restore(); continue
      }
      const k = z * LOOK.figureSize * 0.85; ctx.scale(k, k)
      ctx.fillStyle = 'rgba(70,48,18,.3)'; ctx.beginPath(); ctx.ellipse(2.5, 0.8, row.kind === 'mgProne' ? 12 : 8.5, 3.2, 0, 0, 7); ctx.fill()
      if (row.kind === 'death') {
        const cyc = LOOK.meltTime + 2.4, tt = (t + c * 0.25) % cyc, p = Math.min(1, tt / 0.55)
        const th = p < 0.65 ? 1.5 * (p / 0.65) ** 2 : 1.5 - 0.2 * Math.sin(((p - 0.65) / 0.35) * Math.PI)
        const m = Math.max(0, Math.min(1, (tt - 0.95) / LOOK.meltTime)), sign = c % 2 ? -1 : 1
        if (m > 0) F.drawPuddle(sign * 7, 0, 8.5 * (0.25 + 0.75 * m), P, puddleN, 1)
        if (m < 1) { ctx.globalAlpha = 1 - m * 0.5; ctx.scale(1 + m * 0.35, 1 - m * 0.88); ctx.rotate(th * sign); ctx.scale(sign, 1); F.figure(c % 4 === 3 ? 'mg' : 'rifle', 'side', false, P, c % 4 >= 2, false, g) }
        ctx.restore(); continue
      }
      F.arrowUp(face, P, 6.5, 12)
      const walking = row.kind === 'rifle' || row.kind === 'mg' || row.kind === 'bazooka' || row.kind === 'flame'
      const firing = row.kind === 'rifleAim' || row.kind === 'mgProne'
      const ph = t * 10.5 + c
      const kick = firing ? Math.max(0, 1 - ((t * (row.kind === 'mgProne' ? 6 : 1.2) + c * 0.2) % 1) * 5) : 0
      const kb = 1.4 * LOOK.recoil
      ctx.translate(-Math.cos(face) * kick * kb, -Math.sin(face) * kick * kb * 0.5 - (walking ? Math.abs(Math.sin(ph)) * LOOK.walkBob : 0))
      if (walking && LOOK.walkSway) ctx.rotate(Math.sin(ph) * LOOK.walkSway)
      const vw = F.viewFor(face)
      ctx.scale(LOOK.bodyWidth * (vw.flip ? -1 : 1), LOOK.bodyHeight)
      const kind: FigKind = row.kind === 'mgProne' ? 'mg' : (row.kind as FigKind)
      F.figure(kind, vw.view, row.kind === 'mgProne', P, false, row.kind === 'flame' && Math.sin(t * 9) > 0, g)
      ctx.restore()
    }
  }
  // team divider
  ctx.strokeStyle = 'rgba(60,44,20,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(labW + 4 * cw, 0); ctx.lineTo(labW + 4 * cw, r.height); ctx.stroke()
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
buildControls()
requestAnimationFrame(frame)
