// The sound lab: hear every sound effect and the radio voice, and tune their recipes with
// sliders. It plays through the game's own audio code (audio/audio.ts) and edits the same
// SOUNDS / RADIO / MASTER objects (data/sounds.ts) the game reads, so what you hear ships.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { applyRadio, audioInit, AUD, radioAlarm, radioKey, radioTag, radioVoice, sfx } from './audio/audio'
import { RADIO_ICON } from './ui/radio-icons'
import type { RadioKind } from './sim/types'
import { guardSliders } from './lab-touch'
import { MASTER, RADIO, SOUNDS, type Layer } from './data/sounds'
import { radioLength } from './audio/radio-length'
import { mountLabNav } from './ui/lab-nav'
import { keyEdits, wireSend } from './ui/lab-send'
mountLabNav('sfx')

const $ = (id: string) => document.getElementById(id)!
const LIVE = { sounds: SOUNDS, radio: RADIO, master: MASTER }
const DEFAULT = JSON.parse(JSON.stringify(LIVE))
const get = (o: any, p: string[]) => p.reduce((a, k) => a?.[k], o)
const set = (p: string[], v: unknown) => { const o = get(LIVE, p.slice(0, -1)); o[p[p.length - 1]] = v }

// ---------------- saved tinkering ----------------
const STORE = 'kao-sound-lab'
function leaves(o: any, pre: string[] = []): string[][] {
  if (o === null || typeof o !== 'object') return [pre]
  return Object.entries(o).flatMap(([k, v]) => leaves(v, [...pre, k]))
}
function diff() {
  const out: Record<string, unknown> = {}
  for (const p of leaves(DEFAULT)) { const a = get(LIVE, p), b = get(DEFAULT, p); if (a !== b) out[p.join('.')] = a }
  return out
}
try {
  const s = JSON.parse(localStorage.getItem(STORE) || 'null')
  if (s) for (const [p, v] of Object.entries(s)) if (get(DEFAULT, p.split('.')) !== undefined) set(p.split('.'), v)
} catch (_) { /* start from the game */ }
function changedAny() {
  const n = Object.keys(diff()).length
  $('changed').textContent = n ? `${n} setting${n > 1 ? 's' : ''} changed from the game` : 'Same sounds as the game'
  try { localStorage.setItem(STORE, JSON.stringify(diff())) } catch (_) { /* private mode */ }
}

// ---------------- sliders ----------------
const PITCH = new Set(['freq', 'f0', 'f1', 'sweep', 'lowpass', 'low', 'high', 'pitch'])
const LABEL: Record<string, string> = {
  dur: 'Length (s)', at: 'Starts after (s)', freq: 'Pitch', jitter: 'Random extra pitch', q: 'Narrowness', vol: 'Loudness', sweep: 'Slides to pitch',
  f0: 'Start pitch', f1: 'End pitch', slide: 'Slide time (s)', attack: 'Swell time (s)', lowpass: 'Muffle above', volume: 'Volume',
  gap: 'Shortest gap between two (s)', repeat: 'Times played', every: 'Time between (s)',
  low: 'Cut below', high: 'Cut above', ring: 'Ring', crunch: 'Crunch', syllable: 'Speech speed: seconds per syllable (bigger = slower)', urgent: 'Urgent speech: seconds per syllable', longest: 'Longest a line talks (s)', perWord: 'Syllables per written word', fewest: 'Fewest syllables a line', most: 'Most syllables a line', pauseChance: 'Chance of a pause after a syllable', pause: 'Pause length (x a syllable)',
  urgentPitch: 'Urgent pitch x', otherVoice: 'Anyone else', chatVolume: 'Squad chatter loudness x', alarm: 'Red-line alarm pitch', alarmVolume: 'Red-line alarm loudness', wave: 'Wave shape', filter: 'Filter', glide: 'Slide shape',
}
const CHOICES: Record<string, string[]> = { wave: ['sine', 'triangle', 'square', 'sawtooth'], filter: ['lowpass', 'bandpass', 'highpass'], glide: ['linear', 'exp'] }
// pitch sliders are logarithmic: 20 Hz to 12 kHz
const PITCH_ALARM = 'alarm'
const toHz = (x: number) => Math.round(20 * Math.pow(600, x / 1000)), fromHz = (hz: number) => Math.round((1000 * Math.log(Math.max(20, hz) / 20)) / Math.log(600))
function spec(key: string, v: number) {
  if (key === 'jitter') return { min: 0, max: Math.max(2000, v * 3), step: 10 }
  if (key === 'q' || key === 'ring' || key === 'crunch') return { min: 0.1, max: 10, step: 0.1 }
  if (key === 'repeat') return { min: 1, max: 10, step: 1 }
  if (key === 'urgentPitch') return { min: 0.5, max: 2, step: 0.01 }
  if (key === 'chatVolume') return { min: 0, max: 1, step: 0.01 }
  if (key === 'syllable' || key === 'urgent') return { min: 0.04, max: 0.3, step: 0.005 }
  if (key === 'longest') return { min: 0.3, max: 4, step: 0.05 }
  if (key === 'perWord') return { min: 0.5, max: 4, step: 0.1 }
  if (key === 'fewest') return { min: 1, max: 12, step: 1 }
  if (key === 'most') return { min: 2, max: 30, step: 1 }
  if (key === 'pauseChance') return { min: 0, max: 1, step: 0.05 }
  if (key === 'pause') return { min: 1, max: 3, step: 0.05 }
  if (key === 'vol' || key === 'volume') return { min: 0, max: Math.max(1, +(v * 3).toFixed(2)), step: 0.01 }
  return { min: 0, max: Math.max(0.5, +(v * 3).toFixed(2)), step: 0.005 }
}
const show = (v: number, step: number, hz: boolean) => (hz ? `${v} Hz` : step >= 1 ? String(v) : step >= 0.1 ? v.toFixed(1) : step >= 0.01 ? v.toFixed(2) : v.toFixed(3))

function row(path: string[], label: string, onChange?: () => void) {
  const key = path[path.length - 1], v = get(LIVE, path), def = get(DEFAULT, path), id = 'x-' + path.join('-')
  const el = document.createElement('label'); el.htmlFor = id; el.className = 'srow' + (v !== def ? ' changed' : '')
  const mark = (now: unknown) => { el.classList.toggle('changed', now !== def); onChange?.(); changedAny() }
  if (typeof def === 'string') {
    el.classList.add('pick')
    el.innerHTML = `<span class="sl">${label}</span><select id="${id}">${(CHOICES[key] ?? [def]).map(c => `<option${c === v ? ' selected' : ''}>${c}</option>`).join('')}</select>`
    const s = el.querySelector('select')!; s.addEventListener('change', () => { set(path, s.value); mark(s.value) })
    return el
  }
  const hz = PITCH.has(key) || path[1] === 'voices' || key === 'otherVoice' || key === PITCH_ALARM, R = hz ? { min: 0, max: 1000, step: 1 } : spec(key, def)
  el.innerHTML = `<span class="sl">${label}</span><span class="sv">${show(v, R.step, hz)}</span><input type="range" id="${id}" min="${R.min}" max="${R.max}" step="${R.step}" value="${hz ? fromHz(v) : v}">`
  const inp = el.querySelector('input')!, out = el.querySelector('.sv')!
  inp.addEventListener('input', () => { const n = hz ? toHz(Number(inp.value)) : Number(inp.value); set(path, n); out.textContent = show(n, R.step, hz); mark(n) })
  return el
}
const LAYER_NAME: Record<Layer['k'], string> = { noise: 'Hiss', tone: 'Tone', hum: 'Motor hum' }
const ORDER = ['wave', 'filter', 'glide', 'at', 'dur', 'freq', 'jitter', 'sweep', 'f0', 'f1', 'slide', 'attack', 'q', 'lowpass', 'vol']

// ---------------- sound cards ----------------
function unlock() { audioInit(); applyRadio(); AUD.last = {} }
function play(kind: string, r = 44) { unlock(); setTimeout(() => sfx(kind, 1, r), 30) }
const EXTRA: Record<string, [string, () => void][]> = {
  rifle: [['Volley', () => { unlock(); for (let i = 0; i < 5; i++) setTimeout(() => sfx('rifle'), 30 + i * 140 + Math.random() * 80) }]],
  mg: [['Burst', () => { unlock(); for (let i = 0; i < 6; i++) setTimeout(() => sfx('mg'), 30 + i * 80) }]],
  boom: [['Small', () => play('boom', 16)], ['Big', () => play('boom', 70)]],
}
function buildCards() {
  const box = $('cards'); box.innerHTML = ''
  for (const [kind, S] of Object.entries(SOUNDS)) {
    const card = document.createElement('section'); card.className = 'card'
    card.innerHTML = `<div class="head"><div><h3>${S.name}</h3><p>${S.when}</p></div><div class="plays"></div></div>`
    const plays = card.querySelector('.plays')!
    const b = document.createElement('button'); b.className = 'primary'; b.textContent = '▶ Play'; b.setAttribute('aria-label', `Play ${S.name}`); b.addEventListener('click', () => play(kind)); plays.appendChild(b)
    for (const [l, f] of EXTRA[kind] ?? []) { const e = document.createElement('button'); e.textContent = l; e.addEventListener('click', f); plays.appendChild(e) }
    const d = document.createElement('details'); d.innerHTML = `<summary>Tune<span class="dot" hidden>changed</span></summary>`
    const body = document.createElement('div'); body.className = 'rows'; d.appendChild(body)
    const mark = () => { (d.querySelector('.dot') as HTMLElement).hidden = !Object.keys(diff()).some(k => k.startsWith(`sounds.${kind}.`)) }
    for (const k of ['volume', 'gap', 'repeat', 'every'] as const) if ((S as any)[k] !== undefined) body.appendChild(row(['sounds', kind, k], LABEL[k], mark))
    S.layers.forEach((L, i) => {
      const h = document.createElement('div'); h.className = 'lh'; h.textContent = `Layer ${i + 1}: ${LAYER_NAME[L.k]}`; body.appendChild(h)
      for (const k of ORDER) if ((L as any)[k] !== undefined) body.appendChild(row(['sounds', kind, 'layers', String(i), k], LABEL[k] ?? k, mark))
    })
    mark(); card.appendChild(d); box.appendChild(card)
  }
  // the walkie-talkie
  const card = document.createElement('section'); card.className = 'card radio'
  card.innerHTML = `<div class="head"><div><h3>Radio voice</h3><p>Every radio line: garbled chatter through an old field set</p></div><div class="plays"></div></div>`
  const plays = card.querySelector('.plays')!
  const who = document.createElement('select'); who.setAttribute('aria-label', 'Who is talking')
  who.innerHTML = Object.keys(RADIO.voices).map(k => `<option>${k}</option>`).join('')
  const lines: [string, string][] = [['▶ Line', 'Moving out, holding the ridge.'], ['Urgent', "We're pinned down!"], ['Chatter', 'Contact, C3!'], ['Red line', 'Armor in D2! Bazookas up front!']]
  plays.appendChild(who)
  for (const [l, t] of lines) { const b = document.createElement('button'); if (l.startsWith('▶')) b.className = 'primary'; b.textContent = l; b.addEventListener('click', () => { unlock(); if (l === 'Red line') radioAlarm(); else if (l === 'Chatter') radioTag('contact', RADIO.chatVolume); else radioKey(); setTimeout(() => radioVoice(who.value, t, false, l === 'Chatter' ? RADIO.chatVolume : 1), 60) }); plays.appendChild(b) }
  const d = document.createElement('details'); d.innerHTML = '<summary>Tune<span class="dot" hidden>changed</span></summary>'
  const body = document.createElement('div'); body.className = 'rows'; d.appendChild(body)
  const mark = () => { applyRadio(); (d.querySelector('.dot') as HTMLElement).hidden = !Object.keys(diff()).some(k => k.startsWith('radio.')) }
  for (const k of ['volume', 'low', 'high', 'ring', 'crunch', 'urgentPitch', 'chatVolume', 'alarm', 'alarmVolume'] as const) body.appendChild(row(['radio', k], LABEL[k] ?? k, mark))
  const h = document.createElement('div'); h.className = 'lh'; h.textContent = 'Voice pitch'; body.appendChild(h)
  for (const k of Object.keys(RADIO.voices)) body.appendChild(row(['radio', 'voices', k], k, mark))
  body.appendChild(row(['radio', 'otherVoice'], LABEL.otherVoice, mark))
  mark(); card.appendChild(d); box.appendChild(card)
  box.appendChild(talkCard(who))
  box.appendChild(tagsCard())
  // master volume
  const mbox = $('master'); mbox.innerHTML = ''; mbox.appendChild(row(['master', 'volume'], 'All sound effects', applyRadio))
  changedAny()
}

// ---------------- radio speed and length ----------------
// Lines like the game's, short to long, so you can hear what the speed and length sliders do to each.
const TALK: [string, string][] = [
  ['HQ', 'Roger.'], ['Rifles 1', 'Contact, C3!'], ['Rifles 2', 'Moving out, holding the ridge.'],
  ['HQ', 'Artillery on the way. Heads down.'], ['Rifles 1', 'Pinned in C3! Flare is up, requesting artillery!'],
  ['HQ', 'Enemy armor rolling down the north road toward the bridge, get bazookas up front and dig in by the wall.'],
]
function talkCard(who: HTMLSelectElement) {
  const card = document.createElement('section'); card.className = 'card radio talk'
  card.innerHTML = `<div class="head"><div><h3>Radio voice: speed and length</h3><p>How fast they talk and how long a line can last. Slow them down and cap the length, and they say fewer syllables instead of talking longer.</p></div></div>
    <div class="talkgrid"><div class="rows tune"></div><div><table class="lines"><thead><tr><th></th><th>Line</th><th>Syll.</th><th>Secs</th></tr></thead><tbody></tbody></table>
    <div class="own"><input type="text" placeholder="Type your own line…" aria-label="Your own radio line"><button>▶ Say it</button><span class="ownv"></span></div>
    <div class="plays"><button class="primary" id="talkall">▶ All lines in a row</button></div></div></div>`
  const tbody = card.querySelector('tbody')!, own = card.querySelector('.own input') as HTMLInputElement, ownv = card.querySelector('.ownv')!
  const say = (from: string, text: string) => { unlock(); radioKey(); setTimeout(() => radioVoice(from, text), 60) }
  const fmt = (t: string) => { const L = radioLength(t); return [String(L.syl), L.seconds.toFixed(2)] }
  const refresh = () => {
    tbody.querySelectorAll('tr').forEach((tr, i) => { const [a, b] = fmt(TALK[i][1]); tr.children[2].textContent = a; tr.children[3].textContent = b })
    const [a, b] = own.value.trim() ? fmt(own.value) : ['', '']; ownv.textContent = a ? `${a} syllables, ${b} s` : ''
  }
  for (const [from, text] of TALK) {
    const tr = document.createElement('tr'); tr.innerHTML = `<td><button aria-label="Play">▶</button></td><td><b>${from}:</b> ${text}</td><td></td><td></td>`
    tr.querySelector('button')!.addEventListener('click', () => say(from, text)); tbody.appendChild(tr)
  }
  card.querySelector('.own button')!.addEventListener('click', () => own.value.trim() && say(who.value, own.value))
  own.addEventListener('input', refresh)
  card.querySelector('#talkall')!.addEventListener('click', () => { unlock(); let t = 0; for (const [from, text] of TALK) { setTimeout(() => say(from, text), t * 1000); t += radioLength(text).seconds + 0.9 } })
  const tune = card.querySelector('.tune')!
  for (const k of ['syllable', 'urgent', 'longest', 'perWord', 'fewest', 'most', 'pauseChance', 'pause'] as const) tune.appendChild(row(['radio', k], LABEL[k], refresh))
  refresh(); return card
}

// ---------------- radio tags: what kind of line it is ----------------
// Each kind of line opens with its own little sound and carries its own icon, so you know what it is
// about before it is said. Each button plays the sound, then a line of that kind, as the game would.
const TAGS: [RadioKind | 'alert', string, string, string][] = [
  ['order', 'Order taken', 'Rifles 1', 'Moving to the spot!'],
  ['contact', 'Contact', 'Rifles 2', 'Contact, C3!'],
  ['loss', 'Loss', 'MG 1', 'Man down. 2 left.'],
  ['arrive', 'Help arriving', 'Bazooka 1', 'Bazookas up. Show us the armor.'],
  ['good', 'Good news', 'HQ', 'The well is ours! Hold it!'],
  ['alert', 'Needs you (red line)', 'HQ', 'Armor in D2! Bazookas up front!'],
]
function sayKind(kind: RadioKind | 'alert', from: string, text: string) {
  if (kind === 'alert') radioAlarm(); else radioTag(kind)
  radioVoice(from, text, kind === 'order')
}
function tagsCard() {
  const card = document.createElement('section'); card.className = 'card radio tags'
  card.innerHTML = `<div class="head"><div><h3>Radio tags: what each line is about</h3><p>A short sound before each kind of line, and a matching icon on the radio strip, so you can tell them apart without reading. Lines with no kind (plain talk) play just the voice.</p></div></div>
    <div class="plays tagplays"></div><div class="plays"><button class="primary" id="tagmix">▶ Half a minute of radio</button></div>`
  const plays = card.querySelector('.tagplays')!
  for (const [kind, name, from, text] of TAGS) {
    const b = document.createElement('button'); b.className = 'tagbtn'
    b.innerHTML = `<i class="rk k-${kind}">${RADIO_ICON[kind]}</i>${name}`; b.title = `${from}: ${text}`
    b.addEventListener('click', () => { unlock(); setTimeout(() => sayKind(kind, from, text), 30) }); plays.appendChild(b)
  }
  card.querySelector('#tagmix')!.addEventListener('click', () => {
    unlock(); let t = 0.05
    const seq: [RadioKind | 'alert', string, string][] = [
      ['order', 'Rifles 1', 'Moving to the spot!'], ['contact', 'Rifles 1', 'Contact, C3!'], ['contact', 'Rifles 2', 'Pinned in C4!'],
      ['loss', 'Rifles 2', 'Man down. 3 left.'], ['order', 'Tank 1', 'Rolling out!'], ['alert', 'HQ', 'Armor in D2! Bazookas up front!'],
      ['arrive', 'Bazooka 1', 'Bazookas up. Show us the armor.'], ['good', 'HQ', 'Enemy tank brewed up! Nice shooting, bazookas!'],
      ['loss', 'HQ', 'We lost Rifles 2. Send the next squad in!'], ['arrive', 'Rifles 3', 'Fresh squad, reporting in.'], ['good', 'HQ', 'The well is ours! Hold it!'],
    ]
    for (const [kind, from, text] of seq) { setTimeout(() => sayKind(kind, from, text), t * 1000); t += radioLength(text).seconds + 0.9 + Math.random() * 0.8 }
  })
  const d = document.createElement('details'); d.innerHTML = '<summary>Tune<span class="dot" hidden>changed</span></summary>'
  const body = document.createElement('div'); body.className = 'rows'; d.appendChild(body)
  const mark = () => { (d.querySelector('.dot') as HTMLElement).hidden = !Object.keys(diff()).some(k => k.startsWith('radio.tags.')) }
  for (const [kind, name] of TAGS) {
    if (kind === 'alert') continue
    const h = document.createElement('div'); h.className = 'lh'; h.textContent = name; body.appendChild(h)
    body.appendChild(row(['radio', 'tags', kind, 'pitch'], 'Pitch', mark)); body.appendChild(row(['radio', 'tags', kind, 'volume'], 'Loudness (0 = off)', mark))
  }
  const h = document.createElement('div'); h.className = 'lh'; h.textContent = 'Needs you (red line): the alarm'; body.appendChild(h)
  body.appendChild(row(['radio', 'alarm'], LABEL.alarm, mark)); body.appendChild(row(['radio', 'alarmVolume'], LABEL.alarmVolume, mark))
  mark(); card.appendChild(d); return card
}

// ---------------- a few seconds of battle ----------------
$('mix').addEventListener('click', () => {
  unlock()
  const at = (t: number, f: () => void) => setTimeout(f, t * 1000)
  at(0, () => sfx('engine')); at(0.3, () => sfx('plane'))
  for (let i = 0; i < 26; i++) at(0.2 + Math.random() * 5.5, () => sfx('rifle', 0.4 + Math.random() * 0.6))
  for (const s of [0.8, 2.6, 4.4]) for (let i = 0; i < 6; i++) at(s + i * 0.08, () => sfx('mg', 0.7))
  at(1.2, () => sfx('cannon')); at(1.6, () => sfx('boom', 1, 30)); at(2.1, () => sfx('spark'))
  at(2.4, () => sfx('rocket')); at(3.2, () => sfx('boom', 1, 22)); at(3.4, () => sfx('sizzle', 0.8))
  at(3.0, () => sfx('whistle')); at(4.05, () => sfx('boom', 1, 44)); at(4.6, () => sfx('flame')); at(4.85, () => sfx('flame'))
  at(1.5, () => { radioTag('contact'); radioVoice('Rifles 1', 'Contact north! Taking fire!') })
  at(4.0, () => radioVoice('HQ', 'Artillery on the way. Heads down.'))
})

// ---------------- copy / reset ----------------
$('copy').addEventListener('click', async () => {
  const text = 'Sound lab settings (changes from the game):\n' + JSON.stringify(diff(), null, 2)
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
const ROOT: Record<string, string> = { sounds: 'SOUNDS', radio: 'RADIO', master: 'MASTER' }
wireSend('sfx', 'Sound lab', () => Object.entries(diff()).flatMap(([k, v]) => {
  const [top, ...rest] = k.split('.')
  return keyEdits('src/data/sounds.ts', ROOT[top], { [rest.join('.')]: v })
}))
$('reset').addEventListener('click', () => { for (const p of leaves(DEFAULT)) set(p, get(DEFAULT, p)); applyRadio(); buildCards(); $('copied').textContent = '' })

if (!AUD.on) AUD.on = true // the lab always plays, whatever the game's sound switch says
buildCards()
guardSliders()
