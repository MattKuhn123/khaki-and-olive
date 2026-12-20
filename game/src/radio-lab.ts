// The radio lab: every radio line and map word in src/data/lines.ts as a text box, with when it
// plays (src/data/line-info.ts), a ▶ that says it in the radio voice, and a radio check that runs
// the lines through the game's own radio rules (src/ui/radio-feed.ts) on a phone strip and a laptop log.
// Send to game writes the new wording into lines.ts; Copy settings gives it to paste to Claude.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { line, LINES } from './data/lines'
import { BLANK_HELP, LINE_INFO, SAMPLE, type LineHow, type LineInfo } from './data/line-info'
import { HUD } from './data/hud'
import { audioInit, radioAlarm, radioTag, radioVoice } from './audio/audio'
import { RadioFeed, radioKind, type Heard } from './ui/radio-feed'
import { radioIcon } from './ui/radio-icons'
import type { RadioKind } from './sim/types'
import { mountLabNav } from './ui/lab-nav'
import { wireSend } from './ui/lab-send'
mountLabNav('radio')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-radiolab'
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

// ---------------- the lines: the game's wording, and the lab's ----------------
interface Row { g: string; p: string; info: LineInfo; how: LineHow; from: string; kind?: RadioKind; was: string }
const getAt = (o: any, path: string[]) => path.reduce((a, k) => a?.[k], o)
const ROWS: Row[] = Object.entries(LINE_INFO).flatMap(([g, G]) => Object.entries(G.lines).map(([p, info]) => ({
  g, p, info, how: info.how ?? G.how, from: info.from ?? G.from ?? 'HQ', kind: 'kind' in info ? info.kind : G.kind,
  was: getAt(LINES, [g, ...p.split('.')]) as string,
})))
const id = (r: Row) => `${r.g}.${r.p}`
let now: Record<string, string> = {}
try { const saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (saved && typeof saved === 'object') now = saved } catch (_) { /* */ }
for (const k of Object.keys(now)) if (!ROWS.some(r => id(r) === k)) delete now[k]
const textOf = (r: Row) => now[id(r)] ?? r.was
const changed = (r: Row) => id(r) in now && now[id(r)] !== r.was
const diff = () => Object.fromEntries(ROWS.filter(changed).map(r => [id(r), now[id(r)]]))
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(diff())) } catch (_) { /* */ } }
const blanksIn = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1])
const UPPER = Object.fromEntries(Object.entries(SAMPLE).map(([k, v]) => [k, v.toUpperCase()]))
// the game shows folded lines with every sector named, and puts names in capitals in map words
// only the blanks the game gives this line are filled, so a wrong one shows as it would in the game
const filled = (r: Row, t = textOf(r)) => {
  const all: Record<string, string> = r.g === 'merged' ? { ...SAMPLE, s: 'C3, D4' } : r.g === 'callouts' ? UPPER : SAMPLE
  return line(t, Object.fromEntries((r.info.blanks ?? []).map(b => [b, all[b]])))
}

// ---------------- the list ----------------
const HOW_LABEL: Record<LineHow, string> = { act: 'Red', news: 'News', chat: 'Chatter', order: 'Order', word: 'Map', banner: 'Banner', status: 'Card' }
const RADIO_HOWS: LineHow[] = ['act', 'news', 'chat', 'order']
const isRadio = (r: Row) => RADIO_HOWS.includes(r.how)

function preview(r: Row): string {
  const t = esc(filled(r))
  if (isRadio(r)) {
    const k = radioKind({ tier: r.how === 'act' ? 'act' : undefined, cmd: r.how === 'order', kind: r.kind, key: keyOf(r) })
    return `<span class="rl ${r.how === 'act' ? 'act' : ''} ${r.from === 'HQ' ? 'hq' : ''}">${radioIcon(k)}<b>${esc(r.from)}:</b> ${t}</span>`
  }
  if (r.how === 'word') return `<span class="word ${/ENEMY|LOST|DOWN|HALTED|PINNED|FLARE|MINE|FRIENDLY|SAPPERS|BLOWN|SHOT/.test(r.was) && !/OLIVE|SILENCED|FLAK GUN/.test(r.was) ? 'red' : ''}">${t}</span>`
  if (r.how === 'banner') return `<span class="banner">${t}</span>`
  return `<span class="card">${t}</span>`
}

function rowHtml(r: Row): string {
  const allowed = r.info.blanks ?? []
  return `<div class="ln" data-id="${id(r)}">
    <span class="dot"></span>
    <div class="when">${esc(r.info.when)}<small><span class="badge b-${r.how}">${HOW_LABEL[r.how]}</span>${isRadio(r) ? esc(r.from) : ''}</small></div>
    <div class="ed">
      <input class="tx" type="text" spellcheck="true" value="${esc(textOf(r))}" aria-label="${esc(r.info.when)}">
      ${allowed.length ? `<div class="blanks">Blanks: ${allowed.map(b => `<button type="button" data-b="${b}" title="${esc(BLANK_HELP[b] ?? '')}">{${b}}</button>`).join('')}<span>${allowed.map(b => `${b} = ${esc(BLANK_HELP[b] ?? '')}`).join(' · ')}</span></div>` : ''}
      <div class="warn" hidden></div>
      <div class="pv"></div>
      <div class="was" hidden>In the game now: <s></s></div>
    </div>
    <div class="acts">${isRadio(r) ? '<button type="button" class="play" title="Hear it and put it on the radio check">▶</button>' : ''}<button type="button" class="undo" title="Back to what the game says now">↺</button></div>
  </div>`
}

function paint(el: HTMLElement, r: Row) {
  const t = textOf(r), bad = blanksIn(t).filter(b => !(r.info.blanks ?? []).includes(b))
  el.classList.toggle('changed', changed(r))
  el.classList.toggle('bad', bad.length > 0 || !t.trim())
  const w = el.querySelector<HTMLElement>('.warn')!
  w.hidden = !bad.length && !!t.trim()
  w.textContent = !t.trim() ? 'Empty: the game would show nothing here.' : bad.length ? `The game doesn't fill ${bad.map(b => `{${b}}`).join(', ')} here: it would show as typed.` : ''
  el.querySelector('.pv')!.innerHTML = preview(r)
  const was = el.querySelector<HTMLElement>('.was')!; was.hidden = !changed(r); was.querySelector('s')!.textContent = r.was
}

function build() {
  const list = $('list'), q = ($('find') as HTMLInputElement).value.trim().toLowerCase(), how = ($('how') as HTMLSelectElement).value
  const only = ($('onlyChanged') as HTMLInputElement).checked
  const show = (r: Row) => (!how || r.how === how) && (!only || changed(r)) && (!q || (textOf(r) + ' ' + r.was + ' ' + r.info.when + ' ' + r.from).toLowerCase().includes(q))
  list.innerHTML = Object.entries(LINE_INFO).map(([g, G]) => {
    const rows = ROWS.filter(r => r.g === g && show(r))
    return rows.length ? `<section class="grp" id="g-${g}"><header><h3>${esc(G.title)}</h3><p>${esc(G.note)}</p></header>${rows.map(rowHtml).join('')}</section>` : ''
  }).join('') || '<p class="note" style="padding:20px 0">No lines match.</p>'
  list.querySelectorAll<HTMLElement>('.ln').forEach(el => {
    const r = ROWS.find(x => id(x) === el.dataset.id)!, input = el.querySelector<HTMLInputElement>('input.tx')!
    paint(el, r)
    input.addEventListener('input', () => { now[id(r)] = input.value; if (input.value === r.was) delete now[id(r)]; paint(el, r); nav(); save(); $('copied').textContent = '' })
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && isRadio(r)) play(r) })
    el.querySelectorAll<HTMLButtonElement>('.blanks button').forEach(b => b.addEventListener('click', () => {
      const s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? s, ins = `{${b.dataset.b}}`
      input.value = input.value.slice(0, s) + ins + input.value.slice(e); input.focus(); input.setSelectionRange(s + ins.length, s + ins.length)
      input.dispatchEvent(new Event('input'))
    }))
    el.querySelector('.play')?.addEventListener('click', () => play(r))
    el.querySelector('.undo')!.addEventListener('click', () => { delete now[id(r)]; input.value = r.was; paint(el, r); nav(); save() })
  })
  nav()
}
function nav() {
  $('nav').innerHTML = Object.entries(LINE_INFO).map(([g, G]) => {
    const rows = ROWS.filter(r => r.g === g), n = rows.filter(changed).length
    return `<a href="#g-${g}">${esc(G.title)}<small>${n ? `<b>${n} changed</b> · ` : ''}${rows.length}</small></a>`
  }).join('')
}

// ---------------- the radio check: the game's own radio rules ----------------
const feed = new RadioFeed(() => ({ actHold: HUD.radio.actHold, chatGap: HUD.radio.chatGap, chatMerge: HUD.radio.chatMerge }))
const t0 = performance.now(), clock = () => (performance.now() - t0) / 1000
const heard: { text: string; h: Heard }[] = []
/** A radio line's key, so chatter folds and red lines replace each other the way they do in the game. */
function keyOf(r: Row): string | undefined {
  if (r.how === 'act') return r.g === 'requests' ? 'request' : r.g + '.' + r.p.split('.')[0]
  if (r.g === 'sector' || r.g === 'merged') return r.p === 'arriveAttack' ? 'inAttack' : r.p === 'arriveDefend' ? 'inDefend' : r.p
  return ({ 'squad.fresh': 'fresh', 'squad.manDown': 'down', 'squad.shellHit': 'down', 'squad.lostOne': 'down', 'squad.burning': 'down', 'squad.capture': 'capture' } as Record<string, string>)[id(r)]
    ?? (r.g === 'specialArrive' ? 'arrive' : undefined)
}
function play(r: Row, from = r.from) {
  audioInit()
  const text = filled(r), key = keyOf(r), cmd = r.how === 'order'
  const tier = r.how === 'act' ? 'act' as const : r.how === 'news' ? 'news' as const : r.how === 'chat' ? 'chat' as const : undefined
  const ev = { from, text, cmd, key, s: key && /\{s\}/.test(textOf(r)) ? SAMPLE.s : undefined, tier, kind: r.kind }
  const h = feed.hear(ev, clock())
  heard.push({ text: `${from}: ${text}`, h }); if (heard.length > 60) heard.shift()
  if (!($('mute') as HTMLInputElement).checked && h !== 'skipped' && h !== 'merged') {
    const k = feed.log[feed.log.length - 1]?.kind
    if (k === 'alert') radioAlarm(); else if (k) radioTag(k, h === 'chat' ? 0.6 : 1)
    radioVoice(from, text, cmd, h === 'chat' ? 0.6 : 1)
  }
  strips()
}
function stripHtml(lines: number, pin: number) {
  const { pinned, log } = feed.view(lines, pin)
  return pinned.map(m => `<div class="act">${radioIcon(m.kind)}<b>${esc(m.from)}:</b> ${esc(m.text)}</div>`).join('')
    + log.map((m, i) => `<div class="${m.from === 'HQ' ? 'hq' : ''} ${i < log.length - 3 ? 'old' : ''}">${radioIcon(m.kind)}<b>${esc(m.from)}:</b> ${esc(m.text)}</div>`).join('')
}
function strips() {
  feed.tick(clock())
  const ps = $('phoneStrip'); ps.style.setProperty('--lines', String(HUD.radio.phoneLines)); ps.innerHTML = stripHtml(HUD.radio.phoneLines, HUD.radio.pinPhone)
  $('lapStrip').innerHTML = stripHtml(HUD.radio.laptopLines, HUD.radio.pinLaptop)
  $('heard').innerHTML = heard.map(x => `<div class="h-${x.h}" title="${x.h}">${esc(x.text)}</div>`).join('')
}
setInterval(strips, 500)
$('clear').addEventListener('click', () => { feed.clear(); heard.length = 0; strips() })

/** Twenty seconds of a busy fight: who says what, and when (seconds, halved here; see the timer below). */
const BURST: [number, string, string?][] = [
  [0, 'squad.fresh', 'Rifles 3'], [0.4, 'sector.contact', 'Rifles 1'], [0.8, 'sector.contact', 'Rifles 2'], [1.2, 'threats.armor.radio'],
  [1.8, 'squad.manDown', 'Rifles 1'], [2.2, 'orders.attack', 'Bazooka 1'], [2.8, 'sector.pinned', 'Rifles 2'], [3.4, 'requests.pinned', 'Rifles 2'],
  [4.0, 'squad.shellHit', 'Rifles 3'], [4.6, 'command.oliveTankRocket'], [5.0, 'sector.clear', 'Rifles 1'], [5.4, 'specialArrive.mg', 'MG 1'],
  [6.0, 'command.losing'], [6.6, 'sector.contact', 'Rifles 3'], [7.0, 'squad.capture', 'Rifles 1'], [7.6, 'command.captured'],
  [8.2, 'squad.lostOne', 'MG 1'], [8.8, 'requests.gone', 'Rifles 2'], [9.4, 'mission.mortars'], [10.0, 'sector.clearArmor', 'Tank 1'],
]
$('burst').addEventListener('click', () => {
  audioInit()
  for (const [at, k, from] of BURST) { const r = ROWS.find(x => id(x) === k); if (r) setTimeout(() => play(r, from ?? r.from), at * 2000) }
})

// ---------------- send / copy / reset ----------------
wireSend('radio', 'Radio lab', () => ROWS.filter(changed).map(r => ({ file: 'src/data/lines.ts', path: ['LINES', r.g, ...r.p.split('.')], value: now[id(r)] })))
$('copy').addEventListener('click', async () => {
  const d = diff(), text = Object.keys(d).length ? 'Radio lab (changes from the game, LINES in src/data/lines.ts):\n' + JSON.stringify(d, null, 2) : 'Radio lab: no changes.'
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => { now = {}; save(); build() })
;['find', 'how', 'onlyChanged'].forEach(k => $(k).addEventListener('input', build))

build(); strips()
;(window as any).__radio = { get now() { return now }, diff, ROWS }
