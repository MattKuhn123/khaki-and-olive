// The campaign lab: Matt sets the campaign himself. Chapters (any number, any name) hold operations
// (any number, any biome) in the order players meet them; slots "in planning" hold a place for a
// mission not made yet. The phone frame shows the game's real operations screen with this campaign.
// Send to game writes CAMPAIGNS in src/data/briefings.ts; the unlock rules are in src/sim/campaign.ts.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { CAMPAIGNS, type Campaign, type CampaignSlot } from './data/briefings'
import { CINEMATICS, cineIds } from './data/cinematics'
import { MAPS, type CustomMap } from './data/maps'
import { allMissions } from './missions'
import { mountLabNav } from './ui/lab-nav'
import { MEASURED, MEASURED_ON } from './data/measured'
import { inTargetLength, TIER_LABEL, type Tier } from './sim/difficulty'
import { chapterUnlocks } from './sim/campaign'
import { listEdits, wireSend } from './ui/lab-send'
mountLabNav('campaign')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao2-campaignlab'
/** the Skirmish settings a chapter can unlock: word in the game's data, label as the player sees it */
const UNLOCK_WORDS: Array<[string, string]> = [['easy', 'Light'], ['medium', 'Normal'], ['hard', 'Heavy'], ['hold', 'Hold'], ['destroy', 'Destroy'], ['escort', 'Escort'], ['survive', 'Survive']]
const FILE = 'src/data/briefings.ts'
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const roman = (n: number) => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((o, [v, r]) => { while (n >= (v as number)) { o += r; n -= v as number } return o }, '')

/** The game's campaign as it is now: what changes are measured against. */
const DEF: Campaign[] = clone(CAMPAIGNS)
let C: Campaign[] = clone(DEF)
try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (Array.isArray(s?.chapters)) C = s.chapters } catch (_) { /* */ }

// ---------------- every mission there is ----------------
interface PoolMission { id: string; name: string; sub: string; biome: string; draft: boolean; tier?: Tier }
const short = (n: string) => n.replace(/^Operation\s+/i, '')
function pool(): PoolMission[] {
  const game: PoolMission[] = allMissions().map(m => ({ id: m.id, name: short(m.name), sub: m.sub, biome: m.biome.toLowerCase(), draft: false, tier: m.tier }))
  // maps made in the map lab on this computer and not sent to the game yet
  let drafts: CustomMap[] = []
  try { drafts = JSON.parse(localStorage.getItem('kao2-maplab') || 'null')?.custom ?? [] } catch (_) { /* */ }
  const known = new Set(MAPS.custom.map(c => c.id))
  return [...game, ...drafts.filter(d => d && !known.has(d.id)).map(d => ({ id: d.id, name: short(d.name), sub: d.sub, biome: d.biome, draft: true, tier: d.tier }))]
}
let POOL = pool()
const info = (id: string) => POOL.find(p => p.id === id)
const BIOME_CLASS = (b: string) => `b-${/desert|swamp|alpine|urban|town/.exec(b)?.[0] ?? 'none'}`
/** Where a mission sits now: chapter and slot, or null. */
function whereIs(id: string): [number, number] | null {
  for (let c = 0; c < C.length; c++) { const i = C[c].slots.findIndex(s => 'mission' in s && s.mission === id); if (i >= 0) return [c, i] }
  return null
}

// ---------------- difficulty badges ----------------
// Each mission shows the tier it's meant to be (set in the map lab) and whether the bots agree
// (npm run balance writes what they measured to src/data/measured.ts).
const pct = (v: number) => `${Math.round(v * 100)}%`
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`
function tierBadge(p: PoolMission) {
  const m = p.draft ? undefined : MEASURED[p.id], meant = p.tier
  const label = meant ? TIER_LABEL[meant] : m ? TIER_LABEL[m.tier] : '?'
  const cls = !m || !meant ? 'unk' : m.tier === meant ? 'ok' : 'off'
  const tip = [
    `Meant to be: ${meant ? TIER_LABEL[meant] : 'not set (set it in the map lab, Rules tab)'}`,
    m ? `Bots say: ${TIER_LABEL[m.tier]} (riflemen only ${pct(m.win.grunts)}, all units ${pct(m.win.army)}, units + powers ${pct(m.win.commander)})` : p.draft ? 'Bots say: run the map lab report' : 'Bots say: not measured yet',
    m?.winTime ? `Win length with its toolkit: ${mmss(m.winTime)}${inTargetLength(m.winTime) ? '' : ' (outside 5 to 10 min)'}` : '',
  ].filter(Boolean).join('\n')
  const off = m && meant && m.tier !== meant ? ` → ${TIER_LABEL[m.tier]}` : ''
  const slow = m?.winTime && !inTargetLength(m.winTime) ? ' ⏱' : ''
  return `<span class="tier ${cls}" title="${esc(tip)}">${label}${off}${slow}</span>`
}

// ---------------- drawing ----------------
function render() {
  POOL = pool()
  const used = (id: string) => whereIs(id)
  $('pool').innerHTML = POOL.map(p => {
    const w = used(p.id)
    return `<div class="pm ${BIOME_CLASS(p.biome)}${w ? ' used' : ''}" draggable="true" data-pool="${esc(p.id)}">
      <b>${esc(p.name)}${tierBadge(p)}</b><button type="button" class="mini add" data-add="${esc(p.id)}" title="Add to the last chapter">+</button>
      <small>${esc(p.biome)} · ${w ? `chapter ${roman(w[0] + 1)}, no. ${w[1] + 1}` : 'not in the campaign'}${p.draft ? ' · <span class="draft">map lab draft</span>' : ''}</small></div>`
  }).join('')
  const loose = POOL.filter(p => !p.draft && !used(p.id)).length, drafts = POOL.filter(p => p.draft && used(p.id)).length
  $('poolNote').textContent = [
    loose ? `${loose} not in the campaign: the game lists ${loose === 1 ? 'it' : 'them'} under Field tests.` : 'Every mission in the game has a place.',
    drafts ? `Send the map lab draft${drafts === 1 ? '' : 's'} from the Map lab too, or the game shows ${drafts === 1 ? 'it' : 'them'} as in planning.` : '',
  ].filter(Boolean).join(' ')

  const UN = chapterUnlocks(C)
  const loneWords = UNLOCK_WORDS.filter(([w]) => !UN.some(u => u.includes(w))).map(([, l]) => l)
  if (loneWords.length) $('poolNote').textContent += ` Open from the start in Skirmish (no chapter unlocks them): ${loneWords.join(', ')}.`
  $('chapters').innerHTML = C.map((ch, c) => {
    const slots = ch.slots.map((s, i) => {
      const isM = 'mission' in s, p = isM ? info(s.mission) : null
      const name = isM ? (p ? esc(p.name) : `${esc(s.mission)} <small>(no such mission)</small>`) : '(in planning)'
      const sub = isM && p ? `${tierBadge(p)}<small>${esc(p.biome)}${p.draft ? ' · <span class="draft">draft</span>' : ''}</small>` : ''
      const field = isM
        ? `<input type="text" data-where="${c}.${i}" value="${esc(s.where)}" placeholder="Where (shown under the name)" title="Where it's fought, shown under the name">`
        : `<input type="text" data-plan="${c}.${i}" value="${esc(s.plan)}" placeholder="Working name" title="Shown under (in planning)">`
      return `<div class="slot ${isM ? (p ? BIOME_CLASS(p.biome) : '') : 'plan'}" draggable="true" data-slot="${c}.${i}">
        <span class="n">${String(i + 1).padStart(2, '0')}</span><span><b>${name}</b>${sub}</span>${field}
        <span class="bar">${isM ? `<button type="button" class="mini${(s as any).finale ? ' on' : ''}" data-act="finale" data-at="${c}.${i}" title="Finale: winning this mission plays the ending">★</button>` : ''}<button type="button" class="mini" data-act="sup" data-at="${c}.${i}" title="Earlier">↑</button><button type="button" class="mini" data-act="sdown" data-at="${c}.${i}" title="Later">↓</button><button type="button" class="mini" data-act="sdel" data-at="${c}.${i}" title="Take out">×</button></span></div>`
    }).join('')
    const changed = JSON.stringify(ch) !== JSON.stringify(DEF[c])
    return `<section class="ch${changed ? ' changed' : ''}" data-ch="${c}">
      <div class="ch-head"><span class="ch-no">${roman(c + 1)}</span>
        <input type="text" data-tab="${c}" value="${esc(ch.tab)}" placeholder="Tab" title="The chapter's tab (keep it short)">
        <input type="text" data-title="${c}" value="${esc(ch.title)}" placeholder="Title" title="The chapter's title">
        <span class="bar"><button type="button" class="mini" data-act="cup" data-at="${c}" title="Earlier">↑</button><button type="button" class="mini" data-act="cdown" data-at="${c}" title="Later">↓</button><button type="button" class="mini" data-act="cdel" data-at="${c}" title="Delete chapter (its missions go back to the list)">×</button></span></div>
      <div class="ch-unlocks" title="What clearing this chapter opens in Skirmish. A word no chapter lists is open from the start."><span>Unlocks</span>${UNLOCK_WORDS.map(([w, label]) => `<button type="button" class="mini${UN[c].includes(w) ? ' on' : ''}" data-unlock="${c}.${w}">${label}</button>`).join('')}</div>
      <div class="ch-unlocks" title="A short film that plays before the briefing of this chapter's first operation (words and timing in src/data/cinematics.ts)."><span>Opening film</span><select data-opening="${c}"><option value="">None</option>${cineIds().map(id => `<option value="${id}"${ch.opening === id ? ' selected' : ''}>${esc(CINEMATICS[id].name)}</option>`).join('')}</select>${ch.opening && CINEMATICS[ch.opening] ? `<a href="../play/index.html?cine=${ch.opening}" target="_blank" rel="noopener">Watch ▸</a>` : ''}</div>
      <div class="ch-line"><input type="text" data-line="${c}" value="${esc(ch.line)}" placeholder="The commander's one line for this chapter"></div>
      <div class="slots" data-drop="${c}">${slots || '<div class="empty">Drag missions here.</div>'}</div>
      <div class="bar"><button type="button" class="mini" data-act="plan" data-at="${c}" style="padding:2px 9px">+ In planning</button></div>
    </section>`
  }).join('')
  const n = JSON.stringify(C) === JSON.stringify(DEF) ? '' : '· changed from the game'
  $('changed').textContent = n
  $('tierNote').textContent = MEASURED_ON ? `Difficulty badges: the tier each mission is meant to be; green when the bots agree (measured ${MEASURED_ON}), red with an arrow when they don't, ⏱ when wins fall outside 5 to 10 minutes. Hover for win rates.` : 'Difficulty badges: no bot measurement yet (npm run balance).'
}

// ---------------- changes ----------------
let reloadT = 0
function changed(redraw = true) {
  if (redraw) render()
  else { $('changed').textContent = JSON.stringify(C) === JSON.stringify(DEF) ? '' : '· changed from the game'; document.querySelectorAll<HTMLElement>('.ch').forEach(el => { const c = +el.dataset.ch!; el.classList.toggle('changed', JSON.stringify(C[c]) !== JSON.stringify(DEF[c])) }) }
  $('copied').textContent = ''
  try { localStorage.setItem(SAVE, JSON.stringify({ chapters: C })) } catch (_) { /* */ }
  clearTimeout(reloadT); reloadT = window.setTimeout(loadFrame, redraw ? 150 : 700)
}
const at = (s: string) => s.split('.').map(Number)
const take = (c: number, i: number): CampaignSlot => C[c].slots.splice(i, 1)[0]
/** Put a mission in a chapter at position i (end if missing); a mission already placed moves. */
function place(id: string, c: number, i?: number) {
  const p = info(id), was = whereIs(id)
  let slot: CampaignSlot = { mission: id, where: p?.sub ?? '' }
  if (was) { if (was[0] === c && i !== undefined && was[1] < i) i--; slot = take(was[0], was[1]) }
  C[c].slots.splice(i ?? C[c].slots.length, 0, slot)
}
function moveSlot(fc: number, fi: number, c: number, i?: number) {
  if (fc === c && i !== undefined && fi < i) i--
  const s = take(fc, fi); C[c].slots.splice(i ?? C[c].slots.length, 0, s)
}

document.addEventListener('input', e => {
  const t = e.target as HTMLInputElement, d = t.dataset
  if (d.tab) C[+d.tab].tab = t.value
  else if (d.title) C[+d.title].title = t.value
  else if (d.line) C[+d.line].line = t.value
  else if (d.where) { const [c, i] = at(d.where); (C[c].slots[i] as any).where = t.value }
  else if (d.plan) { const [c, i] = at(d.plan); (C[c].slots[i] as any).plan = t.value }
  else if (d.opening !== undefined) { const ch = C[+d.opening]; if (t.value) ch.opening = t.value; else delete ch.opening; changed(); return }
  else return
  changed(false)
})
document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) return
  if (b.dataset.unlock) {
    const [ci, w] = b.dataset.unlock.split('.'), c = +ci
    const now = chapterUnlocks(C); C.forEach((ch, k) => { ch.unlocks = now[k].slice() })
    const had = C[c].unlocks!.includes(w)
    C.forEach(ch => { ch.unlocks = ch.unlocks!.filter(x => x !== w) })
    if (!had) C[c].unlocks!.push(w)
    changed(); return
  }
  if (b.dataset.add) { if (!C.length) C.push({ tab: 'New', title: 'New chapter', line: '', slots: [], ...(C.some(x => x.unlocks) ? { unlocks: [] } : {}) }); place(b.dataset.add, C.length - 1); changed(); return }
  const act = b.dataset.act; if (!act) return
  const [c, i] = at(b.dataset.at!)
  const swap = <T>(list: T[], a: number, z: number) => { if (z < 0 || z >= list.length) return; [list[a], list[z]] = [list[z], list[a]] }
  if (act === 'cup') swap(C, c, c - 1)
  else if (act === 'cdown') swap(C, c, c + 1)
  else if (act === 'cdel') C.splice(c, 1)
  else if (act === 'plan') C[c].slots.push({ plan: '' })
  else if (act === 'sup') { if (i > 0) swap(C[c].slots, i, i - 1); else if (c > 0) moveSlot(c, i, c - 1) }
  else if (act === 'sdown') { if (i < C[c].slots.length - 1) swap(C[c].slots, i, i + 1); else if (c < C.length - 1) moveSlot(c, i, c + 1, 0) }
  else if (act === 'finale') { const was = (C[c].slots[i] as any).finale; for (const ch of C) for (const sl of ch.slots) delete (sl as any).finale; if (!was) (C[c].slots[i] as any).finale = true }
  else if (act === 'sdel') take(c, i)
  changed()
})
$('addCh').addEventListener('click', () => { C.push({ tab: `Ch. ${roman(C.length + 1)}`, title: 'New chapter', line: '', slots: [], ...(C.some(x => x.unlocks) ? { unlocks: [] } : {}) }); changed() })

// ---------------- drag and drop ----------------
let drag: { pool: string } | { slot: [number, number] } | null = null
document.addEventListener('dragstart', e => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-pool],[data-slot]'); if (!el) return
  if ((e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); return }
  drag = el.dataset.pool ? { pool: el.dataset.pool } : { slot: at(el.dataset.slot!) as [number, number] }
  e.dataTransfer?.setData('text/plain', el.dataset.pool ?? el.dataset.slot!)
  el.classList.add('dragging')
})
const clearMarks = () => document.querySelectorAll('.over,.drop-before,.dragging').forEach(x => x.classList.remove('over', 'drop-before', 'dragging'))
document.addEventListener('dragend', () => { drag = null; clearMarks() })
document.addEventListener('dragover', e => {
  if (!drag) return
  const zone = (e.target as HTMLElement).closest<HTMLElement>('[data-drop]'); if (!zone) return
  e.preventDefault()
  document.querySelectorAll('.over,.drop-before').forEach(x => x.classList.remove('over', 'drop-before'))
  zone.classList.add('over')
  ;(e.target as HTMLElement).closest('.slot')?.classList.add('drop-before')
})
document.addEventListener('drop', e => {
  if (!drag) return
  const zone = (e.target as HTMLElement).closest<HTMLElement>('[data-drop]'); if (!zone) return
  e.preventDefault()
  const c = +zone.dataset.drop!, before = (e.target as HTMLElement).closest<HTMLElement>('.slot')
  const i = before ? at(before.dataset.slot!)[1] : undefined
  if ('pool' in drag) place(drag.pool, c, i)
  else moveSlot(drag.slot[0], drag.slot[1], c, i)
  drag = null; clearMarks(); changed()
})

// ---------------- the phone frame ----------------
const phone = $('phone') as HTMLIFrameElement
const PW = 390, PH = 844
function loadFrame() { phone.src = `../play/index.html?campaignlab${($('openAll') as HTMLInputElement).checked ? '&open' : ''}&t=${Date.now()}` }
function layout() {
  const availH = window.innerHeight - 33 - 20 - 80, s = Math.max(0.4, Math.min(1, availH / PH))
  phone.style.width = PW + 'px'; phone.style.height = PH + 'px'; phone.style.transform = `scale(${s})`
  $('screen').style.width = Math.round(PW * s) + 12 + 'px'; $('screen').style.height = Math.round(PH * s) + 12 + 'px'
  $('cap').textContent = `In the game · phone ${Math.round(s * 100)}%`
}
window.addEventListener('resize', layout)
$('openAll').addEventListener('change', loadFrame)
// map lab drafts can change in another tab
window.addEventListener('storage', e => { if (e.key === 'kao2-maplab') { render(); loadFrame() } })

// ---------------- send / copy / reset ----------------
wireSend('campaign', 'Campaign lab', () => listEdits(FILE, 'CAMPAIGNS', C, DEF))
$('copy').addEventListener('click', async () => {
  const same = JSON.stringify(C) === JSON.stringify(DEF)
  const text = same ? 'Campaign lab: no changes.' : 'Campaign lab (the whole campaign, CAMPAIGNS in src/data/briefings.ts):\n' + JSON.stringify(C, null, 1)
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => { C = clone(DEF); changed() })

render(); layout(); try { localStorage.setItem(SAVE, JSON.stringify({ chapters: C })) } catch (_) { /* */ } loadFrame()
;(window as any).__camp = { get C() { return C }, DEF }
