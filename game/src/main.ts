// The browser game: wires the simulation to the screen, the controls and the sound.
import { AUD, audioInit, cycleMusic, MUS, musicSting, musicStop, musicTheme, musicTick, radioKey, radioVoice, sfx, toggleSound } from './audio/audio'
import { ORDER_NOUN, ORDER_PHONE, POWER_INFO, SPECIAL_HINT } from './data/lines'
import { STATS, type OrderType, type PowerId, type SpecialId } from './data/stats'
import { MISSIONS } from './missions'
import type { MissionDef } from './missions/types'
import { Renderer } from './render/renderer'
import { clamp, dist } from './sim/geom'
import { fmtT, RANKS, reportData } from './sim/report'
import { centroid, DT, Sim } from './sim/sim'
import type { Squad, Unit } from './sim/types'

const $ = (id: string) => document.getElementById(id)!
const touchUI = window.matchMedia?.('(pointer: coarse)').matches
const phoneQ = () => window.matchMedia('(max-width:820px)').matches
const cv = $('cv') as HTMLCanvasElement, mapwrap = $('mapwrap')
const rend = new Renderer(cv)
new ResizeObserver(() => rend.resize()).observe(mapwrap)

let mission: MissionDef = MISSIONS[0]
let sim: Sim | null = null
let running = false, paused = false, speedMul = 1
let selected: Squad | null = null, allSel = false, armedPower: PowerId | null = null
const radioLog: { from: string; text: string }[] = []
let banner: { until: number; tip?: string } | null = null

function loadPowers(M: MissionDef): PowerId[] {
  try { const l = JSON.parse(localStorage.getItem(`kao2-loadout-${M.id}`) || 'null'); if (Array.isArray(l)) { const p = l.filter((k: PowerId) => M.powers.includes(k)).slice(0, STATS.quartermaster.maxPowers); if (reqOf(p) <= STATS.quartermaster.budget) return p } } catch (_) { /* */ }
  return M.standardPowers.slice()
}
const reqOf = (p: PowerId[]) => p.reduce((n, k) => n + STATS.powers[k].req, 0)
let loadout: PowerId[] = loadPowers(mission)

// ---------------- game lifecycle ----------------
function newGame(powers = loadout) {
  sim = new Sim(mission, { seed: (Math.random() * 1e9) | 0, powers })
  rend.setSim(sim, true)
  selected = null; allSel = false; armedPower = null; radioLog.length = 0
  buildCards(); buildCallIn(); buildSupport(); drainEvents(); ui()
}
function startGame(powers: PowerId[]) {
  ;['brief', 'qm', 'ms', 'end'].forEach(id => ($(id).hidden = true))
  newGame(powers); running = true; paused = false; audioInit(); musicTheme(mission.music); queueTip('select'); ui()
}

// ---------------- events from the sim ----------------
function play(kind: string, x?: number, y?: number, r?: number) { sfx(kind, x == null ? 1 : rend.onScreen(x, y!) ? 1 : 0.35, r) }
function drainEvents() {
  if (!sim) return
  for (const ev of sim.drainEvents()) {
    if (ev.e === 'radio') { if (ev.cmd) radioKey(); radioVoice(ev.from, ev.text, ev.cmd); radioLog.push({ from: ev.from, text: ev.text }); if (radioLog.length > 6) radioLog.shift(); uiRadio() }
    else if (ev.e === 'banner') showBanner(ev.t, ev.p)
    else if (ev.e === 'end') endGame(ev.result)
    else { if (ev.e === 'death' && ev.side === 'khaki' && ev.kind === 'rifle') queueTip('respawn'); rend.apply(ev, play) }
  }
}
function showBanner(t: string, p: string, dur = 5) { $('bannerT').textContent = t; $('bannerP').textContent = p; $('banner').hidden = false; banner = { until: performance.now() + dur * 1000 } }
function uiRadio() { $('radio').innerHTML = radioLog.map((m, i) => `<div class="${m.from === 'HQ' ? 'hq' : ''} ${i < radioLog.length - 3 ? 'old' : ''}"><b>${m.from}:</b> ${m.text}</div>`).join('') }

// ---------------- tips (each shows once ever) ----------------
const TIPS: Record<string, () => [string, string]> = {
  select: () => ['Pick a squad', touchUI ? 'Tap a squad card, or "All" for everyone.' : 'Click a squad card, or "All" for everyone.'],
  order: () => ['Give an order', touchUI ? 'Hold the map where they go, or hold an enemy to go after it.' : 'Right-click where they go, or right-click an enemy to go after it.'],
  callin: () => ['Call in specials', 'MGs beat bazookas, bazookas beat tanks, tanks beat MGs.'],
  respawn: () => ['Riflemen are endless', 'Fallen men pop back up by their sergeant.'],
}
let tipsSeen: Record<string, number> = {}; try { tipsSeen = JSON.parse(localStorage.getItem('kao2-tips') || '{}') || {} } catch (_) { /* */ }
let tipQ: string[] = []
function queueTip(id: string) { if (tipsSeen[id]) return; tipsSeen[id] = 1; try { localStorage.setItem('kao2-tips', JSON.stringify(tipsSeen)) } catch (_) { /* */ } tipQ.push(id) }
function pumpTips() {
  if (!sim || banner || sim.over || !tipQ.length) return
  const id = tipQ.shift()!; if (id === 'select' && selected) return
  const [t, p] = TIPS[id](); showBanner(t, p, id === 'select' || id === 'order' ? 12 : 7); banner!.tip = id
}
function doneTip(id: string) { if (banner?.tip === id) banner.until = 0 }

// ---------------- selection ----------------
const liveSquads = () => sim ? sim.squads.filter(q => q.side === 'khaki' && q.members.some(m => m.alive)) : []
const selSquads = () => !selected ? [] : allSel ? liveSquads() : [selected]
function select(sq: Squad | null) { if (!sq || !sq.members.some(m => m.alive)) return; const first = !selected; selected = sq; allSel = false; armedPower = null; doneTip('select'); if (first) queueTip('order'); ui() }
function selectAll() { if (!sim || sim.over) return; const l = liveSquads(); if (!l.length) return; const first = !selected; selected = l[0]; allSel = true; armedPower = null; doneTip('select'); if (first) queueTip('order'); ui() }

// ---------------- squad cards ----------------
const cardEls = new Map<Squad, HTMLButtonElement>()
function buildCards() {
  const box = $('squads'); box.innerHTML = ''; cardEls.clear()
  const all = document.createElement('button'); all.type = 'button'; all.className = 'squad allcard'; all.id = 'sq-all'
  all.innerHTML = '<span class="sq-name">All</span><span class="sq-order">every squad</span>'; all.addEventListener('click', selectAll); box.appendChild(all)
  if (!sim) return
  for (const sq of sim.squads.filter(s => s.side === 'khaki' && (s.role === 'rifle' || s.members.some(m => m.alive)))) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'squad' + (sq.role !== 'rifle' ? ' special' : '')
    const role = sq.role === 'rifle' ? 'Riflemen' : sq.role === 'para' ? 'Paratroopers' : STATS.specials[sq.special!].label
    b.innerHTML = `<span class="sq-key">${sq.num}</span><span class="sq-name">${sq.name}</span><span class="sq-role">${role}</span><span class="pips"></span><span class="sq-order"></span><span class="sq-fb" role="button" tabindex="0" title="Fall back to the trucks" aria-label="${sq.name}: fall back to the trucks">↩</span>`
    const fb = b.querySelector<HTMLElement>('.sq-fb')!
    const fall = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); fallBack(sq) }
    fb.addEventListener('click', fall); fb.addEventListener('keydown', ev => { if ((ev as KeyboardEvent).key === 'Enter' || (ev as KeyboardEvent).key === ' ') fall(ev) })
    b.addEventListener('click', () => { select(sq); const al = sq.members.filter(m => m.alive); if (al.length && rend.view.zoom > 1.05) { const c = centroid(al); rend.centerOn(c.x, c.y - 60) } })
    box.appendChild(b); cardEls.set(sq, b)
  }
}
function fallBack(sq: Squad) {
  if (!sim || !running || sim.over || !sq.members.some(m => m.alive)) return
  sim.issue(sq, 'fallback', 0, 0); drainEvents(); ui()
}
function updateCards() {
  if (!sim) return
  // specials come and go: rebuild when the set of living squads changes
  const want = sim.squads.filter(s => s.side === 'khaki' && (s.role === 'rifle' || s.members.some(m => m.alive)))
  if (want.length !== cardEls.size || want.some(s => !cardEls.has(s))) buildCards()
  for (const [sq, b] of cardEls) {
    const al = sq.members.filter(m => m.alive), L = sq.leader
    b.classList.toggle('sel', allSel ? al.length > 0 : sq === selected)
    b.querySelector('.pips')!.innerHTML = sq.members.map(m => `<span class="pip ${m.isLeader ? 'lead' : ''} ${!m.alive ? 'gone' : m.hp < m.maxHp * 0.6 ? 'hurt' : ''}"></span>`).join('')
    const oe = b.querySelector('.sq-order')!
    if (!al.length) { const s = L ? Math.max(0, Math.ceil((L.respawnAt ?? 0) - sim.t)) : 0; oe.textContent = `Regroup · ${s}s`; oe.classList.add('pin'); b.classList.add('dead'); continue }
    b.classList.remove('dead')
    if (L && !L.alive) { oe.textContent = `No sgt · ${Math.max(0, Math.ceil((L.respawnAt ?? 0) - sim.t))}s`; oe.classList.add('pin'); continue }
    const pinned = al.filter(m => m.supp > STATS.pinnedAt && !m.armored).length >= Math.ceil(al.length / 2)
    const pend = sq.members.filter(m => !m.alive && m.respawnAt != null)
    let reinf = ''
    if (pend.length) { const nx = Math.max(0, Math.ceil(Math.min(...pend.map(m => m.respawnAt!)) - sim.t)); reinf = ` · +${pend.length} ${nx}s` }
    oe.textContent = (pinned ? 'Pinned!' : sq.order.initial ? 'Waiting' : ORDER_NOUN[sq.order.type]) + reinf
    oe.classList.toggle('pin', pinned)
  }
  $('sq-all').classList.toggle('sel', allSel)
}

// ---------------- call-in and support buttons ----------------
const BEATS: Record<SpecialId, string> = { mg: 'beats bazookas', bazooka: 'beats tanks', tank: 'beats MGs', flame: 'burns cover' }
function buildCallIn() {
  const box = $('callin'); box.innerHTML = ''
  for (const id of Object.keys(STATS.specials) as SpecialId[]) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cmd call'; b.id = 'call-' + id
    b.innerHTML = `<span class="top"><span>${STATS.specials[id].short}</span><span class="left"></span></span><span class="beats">${BEATS[id]}</span><span class="cd"></span>`
    b.addEventListener('click', () => callIn(id)); box.appendChild(b)
  }
}
function callIn(id: SpecialId) {
  if (!sim || !running || sim.over) return
  const near = selected && selected.members.some(m => m.alive) ? centroid(selected.members.filter(m => m.alive)) : rend.mouse ?? undefined
  const sq = sim.callSpecial(id, near ?? undefined)
  if (sq) { drainEvents(); buildCards(); select(sq); wheelHint = SPECIAL_HINT[id]; setTimeout(() => { if (wheelHint === SPECIAL_HINT[id]) wheelHint = '' }, 6000) }
  ui()
}
function buildSupport() {
  const box = $('support'); box.innerHTML = ''; if (!sim) return
  box.style.setProperty('--nsup', String(Math.max(1, sim.powers.length)))
  for (const k of sim.powers) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cmd sup'; b.id = 'sup-' + k
    b.innerHTML = `<span class="nm">${POWER_INFO[k].short}</span><span class="cd" id="cd-${k}"></span>`
    b.addEventListener('click', () => { if (!sim || !running || sim.over || !sim.powerReady(k)) return; armedPower = armedPower === k ? null : k; ui() })
    box.appendChild(b)
  }
  ;($('support').closest('.box') as HTMLElement).hidden = !sim.powers.length
}

// ---------------- the HUD ----------------
let wheelHint = '', wheelUses = 0
try { wheelUses = +(localStorage.getItem('kao-wheel') || 0) } catch (_) { /* */ }
function ui() {
  if (!sim) return
  const phone = phoneQ()
  updateCards()
  pumpTips()
  for (const id of Object.keys(STATS.specials) as SpecialId[]) {
    const b = $('call-' + id) as HTMLButtonElement, st = sim.specials[id], ready = sim.specialReady(id) && running
    b.disabled = !ready; b.classList.toggle('out', st.left <= 0)
    b.querySelector('.left')!.textContent = `×${st.left}`
    const wait = Math.ceil(st.readyAt - sim.t)
    b.querySelector('.cd')!.textContent = st.left <= 0 ? 'none left' : wait > 0 ? `${wait}s` : phone ? '' : 'ready'
  }
  for (const k of sim.powers) {
    const b = $('sup-' + k) as HTMLButtonElement; if (!b) continue
    const P = STATS.powers[k] as any, left = Math.ceil(sim.powerReadyAt[k] - sim.t), ready = sim.powerReady(k) && running
    b.disabled = !ready; b.classList.toggle('on', armedPower === k); b.classList.toggle('cant', !ready)
    $('cd-' + k).textContent = left > 0 ? `${left}s` : P.kind === 'cp' ? `${P.cost}CP` : ''
  }
  const sq = selected, has = !!(sq && sq.members.some(m => m.alive) && !sim.over)
  const hint = $('orderHint')
  hint.classList.toggle('teach', !armedPower && wheelUses < 3 && !sim.over && has)
  hint.innerHTML = armedPower ? POWER_INFO[armedPower].hint
    : !has ? (touchUI ? 'Tap a squad card, or a squad on the map, to pick it.' : 'Click a squad card or a squad on the map (or press 1 to 9) to pick it.')
    : wheelHint || (touchUI ? `<b>Hold your finger</b> on the ground, an enemy or a friend to give ${allSel ? 'everyone' : sq!.name} an order. ↩ on a card falls back.` : `<b>Right-click</b> the ground, an enemy or a friend to give ${allSel ? 'everyone' : sq!.name} an order. ↩ on a card (or H) falls back.`)
  const chip = (txt: string, own: string) => `<span class="chip" data-own="${own}">${txt}</span>`
  $('chips').innerHTML = mission.hud(sim).map(c => chip(phone ? c.short : c.text, c.own)).join('') + chip(phone ? `CP ${Math.floor(sim.cp)}` : `CP: ${Math.floor(sim.cp)}`, 'khaki') + chip(phone ? `Lost ${sim.stats.specialsLost}` : `Specials lost: ${sim.stats.specialsLost}`, sim.stats.specialsLost ? 'alert' : '')
  const t = Math.floor(sim.t); $('clock').textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
  $('pauseBtn').textContent = paused ? (phone ? 'Play' : 'Resume') : 'Pause'; $('ptag').hidden = !(paused && running && !sim.over)
  $('speedBtn').textContent = phone ? `${speedMul}×` : `Speed ${speedMul}×`; $('soundBtn').textContent = phone ? (AUD.on ? 'Sound' : 'Muted') : AUD.on ? 'Sound on' : 'Sound off'
  const ml = { hi: 'loud', lo: 'quiet', off: 'off' }[MUS.level]; $('musicBtn').textContent = phone ? `♪ ${ml}` : `Music ${ml}`; ($('musicBtn') as HTMLButtonElement).disabled = !AUD.on
  $('helpBtn').textContent = phone ? '?' : 'Briefing'
  if (banner && performance.now() > banner.until) { $('banner').hidden = true; banner = null }
}

// ---------------- end of mission ----------------
function endGame(result: 'win' | 'lose') {
  if (!sim) return
  selected = null; allSel = false; armedPower = null; musicSting(result === 'win')
  $('stTime').textContent = fmtT(sim.t); $('stK').textContent = String(sim.stats.specialsLost); $('stO').textContent = String(sim.stats.oLost)
  $('endEyebrow').textContent = `${mission.name} · ${result === 'win' ? 'complete' : 'failed'}`
  const et = mission.endText(sim, result); $('endTitle').textContent = et.title; $('endText').textContent = et.text
  const d = reportData(sim), RC = ['', 'b', 's', 'g']
  let best: any = {}; try { best = JSON.parse(localStorage.getItem(`kao2-best-${mission.id}`) || '{}') || {} } catch (_) { best = {} }
  $('medals').innerHTML = d.medals.map(m => {
    const prev = best[m.id] || 0, isNew = m.rank > prev; if (isNew) best[m.id] = m.rank
    return `<div class="mrow"><i class="medal ${RC[m.rank]}"></i><div><b>${m.name}${m.rank ? ' · ' + RANKS[m.rank] : ''}</b><span>${m.val} · ${m.goal}</span></div><em class="${isNew ? 'new' : ''}">${isNew ? 'New best' : 'Best: ' + RANKS[Math.max(prev, m.rank)]}</em></div>`
  }).join('')
  best.ribbons = best.ribbons || []
  $('ribbons').innerHTML = d.ribbons.map(r => { if (r.on && !best.ribbons.includes(r.id)) best.ribbons.push(r.id); return `<span class="rib ${r.on ? 'on' : ''}">${r.on ? '★ ' : ''}${r.name}<br><small>${r.how}</small></span>` }).join('')
  try { localStorage.setItem(`kao2-best-${mission.id}`, JSON.stringify(best)) } catch (_) { /* */ }
  $('bestNote').textContent = `${d.medals.filter(m => m.rank === 3).length}/3 gold · ${d.ribbons.filter(r => r.on).length}/${d.ribbons.length} ribbons`
  setTimeout(() => { $('end').hidden = false }, 1500)
  ui()
}

// ---------------- input: pan, pinch, tap, long-press wheel ----------------
const toWorld = (cx: number, cy: number) => { const r = cv.getBoundingClientRect(); return { x: (cx - r.left - rend.view.ox) / rend.view.sc, y: (cy - r.top - rend.view.oy) / rend.view.sc } }
const localXY = (cx: number, cy: number) => { const r = cv.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top } }
const ptrs = new Map<number, { x: number; y: number }>()
let drag: any = null
cv.addEventListener('contextmenu', e => e.preventDefault())
cv.addEventListener('pointerdown', e => {
  if (!sim) return
  if (e.pointerType === 'mouse' && e.button === 2) { lpCancel(); if (running && !sim.over) openWheel(e.clientX, e.clientY); return }
  if (e.button > 0) return
  try { cv.setPointerCapture(e.pointerId) } catch (_) { /* */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (ptrs.size === 1) { drag = { moved: false, sx: e.clientX, sy: e.clientY, camX: rend.view.camX, camY: rend.view.camY }; lpStart(e.clientX, e.clientY) }
  else if (ptrs.size === 2) { lpCancel(); const [a, b] = [...ptrs.values()]; drag = { pinch: true, moved: true, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: rend.view.zoom } }
})
cv.addEventListener('pointermove', e => {
  if (!sim) return
  if (e.pointerType === 'mouse') rend.mouse = toWorld(e.clientX, e.clientY)
  const pt = ptrs.get(e.pointerId); if (!pt || !drag) return
  pt.x = e.clientX; pt.y = e.clientY
  if (drag.pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()], m = localXY((a.x + b.x) / 2, (a.y + b.y) / 2); rend.zoomAt((drag.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / drag.d0, m.x, m.y) }
  else if (!drag.pinch) {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy
    if (!drag.moved && Math.hypot(dx, dy) > 9) { drag.moved = true; lpCancel() }
    if (drag.moved) { rend.view.camX = drag.camX - dx / rend.view.sc; rend.view.camY = drag.camY - dy / rend.view.sc; rend.updateView() }
  }
})
function endPtr(e: PointerEvent) {
  if (!ptrs.has(e.pointerId)) return
  const tap = drag && !drag.moved && !drag.pinch && !drag.lpFired && ptrs.size === 1 && e.type === 'pointerup'
  lpCancel(); ptrs.delete(e.pointerId)
  if (ptrs.size === 0) { drag = null; if (tap) tapAt(e) }
  else if (ptrs.size === 1) { const [r] = [...ptrs.values()]; drag = { moved: true, sx: r.x, sy: r.y, camX: rend.view.camX, camY: rend.view.camY } }
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr)
cv.addEventListener('wheel', e => { e.preventDefault(); const m = localXY(e.clientX, e.clientY); rend.zoomAt(rend.view.zoom * (e.deltaY < 0 ? 1.18 : 1 / 1.18), m.x, m.y) }, { passive: false })
function tapAt(e: PointerEvent) {
  if (!sim || !running || sim.over) return
  const p = toWorld(e.clientX, e.clientY), l = localXY(e.clientX, e.clientY)
  if (armedPower) { sim.callPower(armedPower, p); armedPower = null; drainEvents(); ui(); return }
  const tag = rend.tagRects.find(t => l.x >= t.x - 4 && l.x <= t.x + t.w + 4 && l.y >= t.y - 6 && l.y <= t.y + t.h + 6)
  if (tag) { select(tag.sq); return }
  let best: Squad | null = null, bd = Math.max(16, 26 / rend.view.sc)
  for (const u of sim.units) if (u.alive && u.side === 'khaki') { const d = dist(u, p) - (u.armored ? 12 : 0); if (d < bd) { bd = d; best = u.squad } }
  if (best) select(best)
}
$('zin').addEventListener('click', () => rend.zoomAt(rend.view.zoom * 1.4, rend.view.cw / 2, rend.view.ch / 2))
$('zout').addEventListener('click', () => rend.zoomAt(rend.view.zoom / 1.4, rend.view.cw / 2, rend.view.ch / 2))
$('zfit').addEventListener('click', () => { rend.view.zoom = 1; rend.updateView() })

const LP_MS = 420, LP_SHOW = 110
let lp: { cx: number; cy: number; raf: number } | null = null
const lpRing = document.createElement('div'); lpRing.className = 'lpring'; lpRing.hidden = true; mapwrap.appendChild(lpRing)
const wheelEl = document.createElement('div'); wheelEl.className = 'wheel'; wheelEl.hidden = true; mapwrap.appendChild(wheelEl)
const wrapXY = (cx: number, cy: number) => { const r = mapwrap.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top } }
function lpStart(cx: number, cy: number) {
  lpCancel(); if (!sim || !running || sim.over || armedPower) return
  const t0 = performance.now(), w = wrapXY(cx, cy)
  lp = { cx, cy, raf: 0 }
  const step = (now: number) => {
    if (!lp) return; const el = now - t0
    if (el > LP_SHOW) { lpRing.hidden = false; lpRing.style.left = w.x + 'px'; lpRing.style.top = w.y + 'px'; lpRing.style.setProperty('--p', Math.min(1, (el - LP_SHOW) / (LP_MS - LP_SHOW)).toFixed(3)) }
    if (el >= LP_MS) { const { cx: x, cy: y } = lp; lpCancel(); if (drag) drag.lpFired = true; try { navigator.vibrate?.(12) } catch (_) { /* */ } openWheel(x, y); return }
    lp.raf = requestAnimationFrame(step)
  }
  lp.raf = requestAnimationFrame(step)
}
function lpCancel() { if (lp) cancelAnimationFrame(lp.raf); lp = null; lpRing.hidden = true }
// What did you press on? An enemy, a friend, or open ground (maybe an enemy objective).
type WheelCtx = { kind: 'enemy'; u: Unit } | { kind: 'friend'; u: Unit } | { kind: 'ground'; enemyObj: boolean }
function wheelContext(p: { x: number; y: number }, mine: Set<Squad>): WheelCtx {
  const r = Math.max(14, 22 / rend.view.sc)
  let best: Unit | null = null, bd = r
  for (const u of sim!.units) if (u.alive && u.side === 'olive' && sim!.visK.has(u)) { const d = dist(u, p) - (u.armored ? 14 : 0); if (d < bd) { bd = d; best = u } }
  if (best) return { kind: 'enemy', u: best }
  bd = r
  for (const u of sim!.units) if (u.alive && u.side === 'khaki' && !mine.has(u.squad)) { const d = dist(u, p) - (u.armored ? 14 : 0); if (d < bd) { bd = d; best = u } }
  if (best) return { kind: 'friend', u: best }
  return { kind: 'ground', enemyObj: sim!.points.some(pt => !pt.base && Math.hypot(pt.x - p.x, pt.y - p.y) < pt.r && pt.owner !== 'khaki') }
}
const TARGET_POWERS: PowerId[] = ['arty', 'air', 'napalm', 'uav', 'smoke']
type WheelItem = { order?: OrderType; power?: PowerId }
function closeWheel() { wheelEl.hidden = true; wheelEl.innerHTML = ''; if (sim) ui() }
function openWheel(cx: number, cy: number) {
  if (!sim || !running || sim.over) return
  let p = toWorld(cx, cy); const w = wrapXY(cx, cy)
  armedPower = null
  const sq = selected && selected.members.some(m => m.alive) ? selected : null
  wheelEl.hidden = false
  if (!sq) {
    wheelEl.innerHTML = `<div class="wbg"></div><div class="wdot" style="left:${w.x}px;top:${w.y}px"></div><div class="wmsg" style="left:${clamp(w.x, 80, mapwrap.clientWidth - 80)}px;top:${w.y}px">Tap a squad first</div>`
    wheelEl.querySelector('.wbg')!.addEventListener('pointerdown', ev => { ev.preventDefault(); closeWheel() })
    setTimeout(() => { if (wheelEl.querySelector('.wmsg')) closeWheel() }, 1300); return
  }
  const squads = allSel ? liveSquads() : [sq]
  const ctx = wheelContext(p, new Set(squads))
  const target = ctx.kind === 'ground' ? null : ctx.u
  if (target) p = { x: target.x, y: target.y }
  let items: WheelItem[], best: OrderType, label: string
  if (ctx.kind === 'enemy') {
    items = [{ order: 'attack' }, { order: 'suppress' }, { order: 'flank' }]
    for (const k of TARGET_POWERS) if (sim.powers.includes(k) && sim.powerReady(k)) items.push({ power: k })
    best = 'attack'; label = target!.armored ? 'Olive tank' : `Olive ${target!.kind === 'rifle' ? 'rifleman' : STATS.specials[target!.kind as SpecialId]?.label ?? target!.kind}`
  } else if (ctx.kind === 'friend') {
    items = [{ order: 'escort' }, { order: 'move' }, { order: 'defend' }]
    best = 'escort'; label = target!.squad.name
  } else {
    items = ctx.enemyObj ? [{ order: 'attack' }, { order: 'move' }, { order: 'defend' }, { order: 'recon' }] : [{ order: 'move' }, { order: 'defend' }, { order: 'recon' }]
    best = ctx.enemyObj ? 'attack' : 'move'; label = ctx.enemyObj ? 'Enemy objective' : ''
  }
  const n = items.length, R0 = n > 5 ? 80 : 64, m = R0 + 34, W0 = mapwrap.clientWidth, H0 = mapwrap.clientHeight
  const ox = W0 < 2 * m ? W0 / 2 : clamp(w.x, m, W0 - m), oy = H0 < 2 * m ? H0 / 2 : clamp(w.y, m, H0 - m)
  let h = `<div class="wbg"></div><div class="wdot" style="left:${w.x}px;top:${w.y}px"></div><div class="wc" style="left:${ox}px;top:${oy}px">${allSel ? '★' : sq.key}</div>`
  if (label) h += `<div class="wctx" style="left:${ox}px;top:${oy + 19}px">${label}</div>`
  items.forEach((it, i) => {
    const a = ((-90 + (360 / n) * i) * Math.PI) / 180, x = (ox + Math.cos(a) * R0).toFixed(1), y = (oy + Math.sin(a) * R0).toFixed(1)
    if (it.order) h += `<button type="button" class="wo${it.order === best ? ' best' : ''}" data-w="${it.order}" style="left:${x}px;top:${y}px;animation-delay:${i * 18}ms">${ORDER_NOUN[it.order].replace(' ', '<br>')}</button>`
    else { const P = STATS.powers[it.power!] as any; h += `<button type="button" class="wo pw" data-p="${it.power}" style="left:${x}px;top:${y}px;animation-delay:${i * 18}ms">${POWER_INFO[it.power!].short}${P.kind === 'cp' ? `<small>${P.cost}CP</small>` : ''}</button>` }
  })
  wheelEl.innerHTML = h
  const who = allSel ? 'Everyone' : sq.name
  wheelHint = `${who}: ${ORDER_PHONE[best]}`
  wheelEl.querySelector('.wbg')!.addEventListener('pointerdown', ev => { ev.preventDefault(); wheelHint = ''; closeWheel() })
  const done = () => { drainEvents(); doneTip('order'); queueTip('callin'); wheelUses++; try { localStorage.setItem('kao-wheel', String(wheelUses)) } catch (_) { /* */ } ui() }
  wheelEl.querySelectorAll<HTMLButtonElement>('.wo').forEach(b => {
    b.addEventListener('pointerenter', () => { wheelHint = b.dataset.p ? POWER_INFO[b.dataset.p].hint : `${who}: ${ORDER_PHONE[b.dataset.w as OrderType]}`; ui() })
    b.addEventListener('click', () => {
      wheelHint = ''; closeWheel()
      if (!sim || sim.over) return
      if (b.dataset.p) { const pk = b.dataset.p as PowerId; if (sim.powerReady(pk)) sim.callPower(pk, target ? { x: target.x, y: target.y } : p); done(); return }
      const k = b.dataset.w as OrderType
      for (const q of squads) { if (target && q === target.squad) continue; sim.issue(q, k, p.x, p.y, false, target && k !== 'move' && k !== 'defend' ? target : null) }
      done()
    })
  })
  ui()
}

// ---------------- buttons and keys ----------------
$('pauseBtn').addEventListener('click', () => { paused = !paused; ui() })
$('resumeBtn').addEventListener('click', () => { paused = false; ui() })
let restartArm = 0
$('restartBtn').addEventListener('click', () => {
  const b = $('restartBtn')
  if (performance.now() > restartArm) { restartArm = performance.now() + 3000; b.textContent = 'Sure?'; b.classList.add('warn'); setTimeout(() => { b.textContent = 'Restart'; b.classList.remove('warn') }, 3000); return }
  restartArm = 0; b.textContent = 'Restart'; b.classList.remove('warn'); closeWheel(); startGame(loadout)
})
$('speedBtn').addEventListener('click', () => { speedMul = speedMul === 1 ? 2 : 1; ui() })
$('soundBtn').addEventListener('click', () => { toggleSound(); ui() })
$('musicBtn').addEventListener('click', () => { cycleMusic(); ui() })
window.addEventListener('pointerdown', () => { if (AUD.on) audioInit() }, { capture: true })
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !wheelEl.hidden) { closeWheel(); return }
  if (!sim || !running || !$('brief').hidden || !$('qm').hidden || !$('ms').hidden) return
  const k = e.key.toLowerCase()
  if (k === ' ') { e.preventDefault(); paused = !paused; ui(); return }
  if (sim.over) return
  if (k === '0') return selectAll()
  if (k >= '1' && k <= '9') return select(sim.squads.find(s => s.side === 'khaki' && s.num === +k && s.members.some(m => m.alive)) ?? null)
  const ck: Record<string, SpecialId> = { g: 'mg', b: 'bazooka', t: 'tank', f: 'flame' }
  if (ck[k]) return callIn(ck[k])
  for (const pk of sim.powers) if (POWER_INFO[pk].key === k && sim.powerReady(pk)) { armedPower = armedPower === pk ? null : pk; ui(); return }
  if (k === 'h') { for (const q of selSquads()) fallBack(q); return }
  if (k === 'escape') { armedPower = null; ui() }
})

// ---------------- briefing ----------------
let bPage = 0; const B_PAGES = document.querySelectorAll('.bpage').length
const card = () => document.querySelector('#brief .brief-card')!
function briefQuick() { card().classList.remove('manual-mode'); $('briefBody').scrollTop = 0; $('beginBtn').textContent = running ? 'Back to the map' : 'Begin' }
function briefShow(i: number) {
  card().classList.add('manual-mode'); bPage = clamp(i, 0, B_PAGES - 1)
  document.querySelectorAll<HTMLElement>('.bpage').forEach(el => { el.hidden = +el.dataset.p! !== bPage })
  document.querySelectorAll('.btab').forEach(el => el.setAttribute('aria-selected', String(+(el as HTMLElement).dataset.p! === bPage)))
  $('briefBody').scrollTop = 0; $('beginBtn').textContent = bPage < B_PAGES - 1 ? 'Next ›' : running ? 'Back to the map' : 'Begin'
}
document.querySelectorAll<HTMLElement>('.btab').forEach(el => el.addEventListener('click', () => briefShow(+el.dataset.p!)))
$('bPrev').addEventListener('click', () => (bPage ? briefShow(bPage - 1) : briefQuick()))
$('bManual').addEventListener('click', () => briefShow(0))
if (!touchUI) document.querySelectorAll('.hold-word').forEach(el => (el.textContent = 'Right-click the map'))
function fitVV() { try { const h = window.visualViewport ? window.visualViewport.height : window.innerHeight; document.documentElement.style.setProperty('--vvh', Math.round(Math.min(h, window.innerHeight)) + 'px') } catch (_) { /* */ } }
fitVV(); window.addEventListener('resize', fitVV); window.visualViewport?.addEventListener('resize', fitVV)
$('helpBtn').addEventListener('click', () => { paused = true; $('beginTop').textContent = running ? 'Close' : 'Begin'; $('brief').hidden = false; briefQuick(); ui() })
const closeBrief = () => { $('brief').hidden = true; if (!running) { openQM(); return } paused = false; ui() }
$('beginBtn').addEventListener('click', () => { if (document.querySelector('#brief .manual-mode') && bPage < B_PAGES - 1) briefShow(bPage + 1); else closeBrief() })
$('beginTop').addEventListener('click', closeBrief)
function fillBrief() {
  $('bShort').innerHTML = mission.briefing.short; $('bTip').textContent = 'Tip: ' + mission.briefing.tip
  $('bMission').innerHTML = mission.briefing.intro; $('bRules').innerHTML = mission.briefing.rules.map(r => `<li>${r}</li>`).join('')
  $('briefEyebrow').textContent = `Mission ${String(mission.number).padStart(2, '0')} · ${mission.biome}`
  $('brandSub').textContent = `${mission.name} · ${mission.sub.toLowerCase()}`
  $('bPowers').innerHTML = '<tr><th>Power</th><th>Cost</th><th>What it does</th></tr>' + mission.powers.map(k => { const P = STATS.powers[k] as any; return `<tr><td>${POWER_INFO[k].name}</td><td>${P.kind === 'timer' ? P.cooldown + ' s' : P.cost + ' CP'}</td><td>${POWER_INFO[k].what}</td></tr>` }).join('')
}

// ---------------- quartermaster: powers only ----------------
let qmSel: PowerId[] = []
function openQM() { musicStop(); loadout = loadPowers(mission); qmSel = loadout.slice(); running = false; $('qm').hidden = false; renderQM() }
function renderQM() {
  const Q = STATS.quartermaster, left = Q.budget - reqOf(qmSel)
  $('qmBudget').textContent = `Requisition: ${left} of ${Q.budget} left`
  $('qmPowersH').textContent = `up to ${Q.maxPowers}`; $('qmTitle').textContent = `Quartermaster · ${mission.name.replace('Operation ', '')}`
  $('qmPowers').innerHTML = mission.powers.map(k => {
    const on = qmSel.includes(k), P = STATS.powers[k] as any, dis = !on && (P.req > left || qmSel.length >= Q.maxPowers)
    return `<button type="button" class="qt" data-k="${k}" aria-pressed="${on}" ${dis ? 'disabled' : ''}><b>${POWER_INFO[k].name}</b><span>${POWER_INFO[k].what}</span><span class="kind">${P.kind === 'timer' ? `timer · ${P.cooldown}s` : `${P.cost} CP each`}</span><em>${P.req}</em></button>`
  }).join('')
  $('qmPowers').querySelectorAll<HTMLElement>('.qt').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k as PowerId, i = qmSel.indexOf(k); if (i >= 0) qmSel.splice(i, 1); else qmSel.push(k); qmSel.sort((a, c) => mission.powers.indexOf(a) - mission.powers.indexOf(c)); renderQM() }))
}
function deploy(p: PowerId[]) {
  if (reqOf(p) > STATS.quartermaster.budget) return
  loadout = p.slice(); try { localStorage.setItem(`kao2-loadout-${mission.id}`, JSON.stringify(loadout)) } catch (_) { /* */ }
  startGame(loadout)
}
$('qmDeploy').addEventListener('click', () => deploy(qmSel)); $('qmDeploy2').addEventListener('click', () => deploy(qmSel))
$('qmStd').addEventListener('click', () => deploy(mission.standardPowers))

// ---------------- mission select ----------------
function openMissions() {
  musicStop(); running = false; ['brief', 'qm', 'end'].forEach(id => ($(id).hidden = true))
  $('msList').innerHTML = MISSIONS.map(M => {
    let best: any = {}; try { best = JSON.parse(localStorage.getItem(`kao2-best-${M.id}`) || '{}') || {} } catch (_) { /* */ }
    const RC = ['', 'b', 's', 'g'], med = ['speed', 'carnage', 'thrift'].map(k => `<i class="medal ${RC[best[k] || 0]}" title="${k}"></i>`).join('')
    return `<button type="button" class="mcard ${M === mission ? 'cur' : ''}" data-m="${M.id}"><span class="swatch" style="background:#d6bf8e"></span><span class="bi">Mission ${String(M.number).padStart(2, '0')} · ${M.biome}</span><b>${M.name}</b><p>${M.pitch}</p><span class="best">Best ${med} ${(best.ribbons || []).length}/${M.ribbons.length} ribbons</span></button>`
  }).join('') + '<p class="sub" style="margin:8px 2px">Rebuild preview: Operation Sandbox with the new unit triangle. Frostbite comes back later.</p>'
  $('msList').querySelectorAll<HTMLElement>('.mcard').forEach(b => b.addEventListener('click', () => pickMission(b.dataset.m!)))
  $('ms').hidden = false
}
function pickMission(id: string) {
  mission = MISSIONS.find(m => m.id === id)!; loadout = loadPowers(mission)
  newGame(); fillBrief(); rend.view.init = false; rend.resize()
  $('ms').hidden = true; running = false; $('beginTop').textContent = 'Begin'; $('brief').hidden = false; briefQuick(); ui()
}
$('toMissions').addEventListener('click', openMissions); $('endMissions').addEventListener('click', openMissions)
const replay = () => { $('end').hidden = true; openQM() }
$('againBtn').addEventListener('click', replay); $('againTop').addEventListener('click', replay)

// ---------------- the loop ----------------
let last = performance.now(), acc = 0, uiT = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (sim && running && !paused && !sim.over) {
    acc += dt * speedMul; let n = 0
    while (acc >= DT && n < 10) { sim.tick(DT); acc -= DT; n++ }
    if (n >= 10) acc = 0
    drainEvents()
    rend.step(dt * speedMul)
  } else if (sim?.over) { drainEvents(); rend.step(dt) }
  rend.render({ squads: selSquads(), all: allSel }, armedPower)
  if (sim) { let hot = false; for (const s of sim.units) if (s.alive && ((s.side === 'olive' && sim.visK.has(s)) || sim.t - s.lastFired < 3)) { hot = true; break } musicTick(hot, sim.t, running && !paused && !sim.over) }
  uiT -= dt; if (uiT <= 0) { uiT = 0.25; ui() }
  requestAnimationFrame(frame)
}
newGame(); fillBrief(); openMissions()
requestAnimationFrame(frame)
;(window as any).__kao = { get sim() { return sim }, rend, startGame, MISSIONS }
