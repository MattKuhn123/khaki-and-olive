// The music lab: the soundtrack library. Add a song by pasting its BeepBox link, edit one by pasting its
// new link (it keeps its id, so everything that plays it plays the new version), take one out, listen
// to any of them with the calm <-> combat mix, and say which channels belong to which layer.
// It only decides what is AVAILABLE. Which song plays where is picked in the map lab (each map's
// Story tab) and the title lab. It plays through the game's own MusicDirector, and edits the same
// THEMES list (data/songs.ts) the game reads, so what you hear ships.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { loadBeepbox, MusicDirector } from './audio/music-director'
import { beepboxLink, carryLayers, clock, hashOf, SHORT_LOOP_SECONDS, songInfo, type SongInfo } from './audio/song-info'
import { themeId } from './audio/theme'
import { CINEMATICS } from './data/cinematics'
import { ENDING } from './data/ending'
import { MAPS } from './data/maps'
import { STINGS, THEMES, type LayerName, type Layers, type Theme } from './data/songs'
import { TITLE } from './data/title'
import { guardSliders } from './lab-touch'
import { mountLabNav } from './ui/lab-nav'
import { labLink, labOpen, onLabOpen } from './ui/lab-link'
import { smallEdits, wireSend, copySettings } from './ui/lab-send'
mountLabNav('music')

const $ = (id: string) => document.getElementById(id)!
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
const DEFAULT = clone(THEMES)
let LIVE: Record<string, Theme> = clone(THEMES)
const STORE = 'kao-music-lab'
try { const s = JSON.parse(localStorage.getItem(STORE) || 'null'); if (s && typeof s === 'object' && Object.keys(s).length) LIVE = s } catch (_) { /* start from the game */ }
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(LIVE)) } catch (_) { /* private mode */ } }

const LAYERS: [LayerName | 'off', string][] = [['base', 'Always'], ['calm', 'Calm'], ['combat', 'Combat'], ['off', 'Off']]
const layerOf = (t: Theme, ch: number): LayerName | 'off' => (['base', 'calm', 'combat'] as LayerName[]).find(l => t.layers[l].includes(ch)) ?? 'off'

// What each song's link says about it (length, channels). Read once per song text.
const bb = loadBeepbox()
const infos = new Map<string, SongInfo | string>()
function info(hash: string): SongInfo | string {
  let i = infos.get(hash)
  if (!i) { try { i = songInfo(bb, hash) } catch (e) { i = (e as Error).message } infos.set(hash, i) }
  return i
}

// ---------------- where each song is used ----------------
/** Everything that plays this song: the title screen, the ending, the chapter films and every map that picks it or falls back to it. */
function usedBy(id: string): { name: string; picks: boolean; at: string[] }[] {
  const out: { name: string; picks: boolean; at: string[] }[] = []
  if (themeId(TITLE.music.theme, LIVE) === id) out.push({ name: 'the title screen', picks: TITLE.music.theme === id, at: ['title'] })
  if (themeId(ENDING.music.theme, LIVE) === id) out.push({ name: 'the ending', picks: ENDING.music.theme === id, at: [] })
  for (const [k, c] of Object.entries(CINEMATICS)) if (themeId(c.music, LIVE) === id) out.push({ name: `the ${c.name} film`, picks: c.music === id, at: ['title', k] })
  for (const m of MAPS.custom) if (themeId(m.music, LIVE) === id) out.push({ name: m.name, picks: m.music === id, at: ['maps', m.id, 'story'] })
  return out
}
/** Places that name this song and would fall back to another one if it were removed. */
const namedBy = (id: string) => usedBy(id).filter(u => u.picks).map(u => u.name)

// ---------------- listening ----------------
let ctx: AudioContext | null = null
let director: MusicDirector | null = null
let playing: string | null = null
let mix = 0.5
function unlock() {
  if (!ctx) { ctx = new AudioContext(); director = new MusicDirector(ctx, ctx.destination); director.setVolume(0.8) }
  if (ctx.state === 'suspended') void ctx.resume()
}
function layerMap(t: Theme): Record<string, number[]> {
  const m: Record<string, number[]> = {}
  for (const l of ['base', 'calm', 'combat'] as LayerName[]) if (t.layers[l].length) m[l] = t.layers[l]
  return m
}
function play(id: string) {
  unlock(); const t = LIVE[id]; if (!t) return
  if (typeof info(t.hash) === 'string') return
  const m = layerMap(t)
  if (!Object.keys(m).length) { $('copied').textContent = 'Every channel is Off, so there is nothing to hear.'; return }
  director!.playTheme(t.hash, m); director!.setIntensity(mix); playing = id; $('copied').textContent = ''
  buildThemes()
}
function stop() { director?.stop(); playing = null; buildThemes(); buildStings() }
function sting(hash: string) { unlock(); director!.stop(); playing = null; director!.playStinger(hash); buildThemes() }

// ---------------- out to BeepBox ----------------
/** Copy and Open buttons that take a song back out to BeepBox, exactly as it was pasted in. */
const outBtns = (hash: string) => `<button data-bblink="${esc(hash)}" title="Copy this song's BeepBox link">Copy link</button>`
  + `<a class="btn" href="${esc(beepboxLink(hash))}" target="_blank" rel="noopener" title="Open this song in BeepBox in a new tab">Open in BeepBox ↗</a>`
function wireOut(host: HTMLElement) {
  host.querySelectorAll<HTMLButtonElement>('[data-bblink]').forEach(b => b.addEventListener('click', async () => {
    const link = beepboxLink(b.dataset.bblink!)
    try { await navigator.clipboard.writeText(link); b.textContent = 'Copied ✓'; setTimeout(() => { b.textContent = 'Copy link' }, 1500); $('copied').textContent = 'BeepBox link copied. Paste it into your browser\'s address bar to open it in BeepBox.' }
    catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = link; ta.select(); $('copied').textContent = 'Copy the BeepBox link below.' }
  }))
}

// ---------------- what changed ----------------
const edits = () => smallEdits('src/data/songs.ts', ['THEMES'], LIVE, DEFAULT)
const sameTheme = (id: string) => DEFAULT[id] && JSON.stringify(DEFAULT[id]) === JSON.stringify(LIVE[id])
function changedNote() {
  const was = Object.keys(DEFAULT), now = Object.keys(LIVE)
  const added = now.filter(k => !DEFAULT[k]).length, removed = was.filter(k => !LIVE[k]).length
  const edited = now.filter(k => DEFAULT[k] && !sameTheme(k)).length
  const bits = [added && `${added} added`, removed && `${removed} removed`, edited && `${edited} changed`].filter(Boolean)
  $('changed').textContent = bits.length ? `Changes from the game: ${bits.join(', ')}.` : 'Same songs as the game.'
}
function touched() { save(); changedNote() }

// ---------------- editing a song: a new link in the old one's place ----------------
/** The song whose Edit box is open, what is typed in it, and what was wrong with it. */
let editing: string | null = null, editText = '', editMsg = ''
/** What the last replacement did, shown on that song's own card (the top of the page may be out of sight). */
let swapped: { id: string; text: string } | null = null
/** The version each song had before it was replaced, so it can be put back. */
const before = new Map<string, Pick<Theme, 'hash' | 'layers'>>()
const oldVersion = (id: string) => before.get(id) ?? (DEFAULT[id] && DEFAULT[id].hash !== LIVE[id].hash ? DEFAULT[id] : null)
function openEdit(id: string | null) {
  editing = id; editText = ''; editMsg = ''; swapped = null; buildThemes()
  if (id) document.querySelector<HTMLTextAreaElement>('[data-editlink]')?.focus()
}
/** Swaps the song under this id. If it is playing, the new version takes over. */
function swap(id: string, v: Pick<Theme, 'hash' | 'layers'>, text: string) {
  LIVE[id].hash = v.hash; LIVE[id].layers = clone(v.layers); touched()
  editing = null; editText = ''; editMsg = ''; swapped = { id, text }
  if (playing === id) play(id); else buildThemes()
}
function replaceSong(id: string) {
  const t = LIVE[id], hash = hashOf(editText)
  let i: SongInfo
  try { i = songInfo(bb, hash) } catch (e) { editMsg = (e as Error).message; buildThemes(); return }
  if (hash === t.hash) { editMsg = 'That is the version it already has.'; buildThemes(); return }
  const twin = Object.values(LIVE).find(o => o.hash === hash)
  if (twin) { editMsg = `That song is already in the list, as "${twin.name}".`; buildThemes(); return }
  const was = info(t.hash), old = clone({ hash: t.hash, layers: t.layers })
  const layers = typeof was === 'string' ? { base: i.channels.map((_, ch) => ch), calm: [], combat: [] } : carryLayers(t.layers, was.channels, i.channels)
  const same = typeof was !== 'string' && was.channels.length === i.channels.length && was.channels.every((c, ch) => c.drum === i.channels[ch].drum)
  before.set(id, old)
  swap(id, { hash, layers }, `Song replaced. ${same ? 'Its channel tags are kept.' : 'It has different channels now, so check their tags below.'} Press Send to game when you are happy with it.`)
}
function putBack(id: string) {
  const v = oldVersion(id); if (!v) return
  before.delete(id); swap(id, v, 'The version before is back.')
}

// ---------------- the cards ----------------
const confirming = new Set<string>()
function buildThemes() {
  const host = $('themes'); const open = new Set([...host.querySelectorAll<HTMLDetailsElement>('details[open]')].map(d => d.dataset.id!))
  host.innerHTML = ''
  const ids = Object.keys(LIVE)
  if (!ids.length) host.innerHTML = '<p class="note">No songs. Paste a BeepBox link above to add one: the game needs at least one.</p>'
  for (const id of ids) {
    const t = LIVE[id], i = info(t.hash), card = document.createElement('div')
    card.className = 'card' + (!DEFAULT[id] ? ' fresh' : sameTheme(id) ? '' : ' changed')
    card.id = 'song-' + id
    const used = usedBy(id), named = namedBy(id)
    let facts: string
    if (typeof i === 'string') facts = `<span class="warn">${esc(i)}</span>`
    else {
      const short = i.loopSeconds < SHORT_LOOP_SECONDS
      facts = `<span>Length <b>${clock(i.seconds)}</b></span><span>Repeats every <b>${clock(i.loopSeconds)}</b> (${i.loopBars} bar${i.loopBars === 1 ? '' : 's'}${i.introBars ? `, after a ${i.introBars}-bar intro` : ''})</span>`
        + (short ? `<span class="flag" title="A 5 to 10 minute mission would hear it about ${Math.round(420 / i.loopSeconds)} times">Short loop</span>` : '<span class="ok">Loop is long enough</span>')
    }
    const usedHtml = used.length
      ? `<p class="used">Plays in: ${used.slice(0, 5).map(u => (u.at.length ? labLink(u.name, u.at[0], ...u.at.slice(1)) : esc(u.name)) + (u.picks ? '' : ' <span class="ok">(by default)</span>')).join(', ')}${used.length > 5 ? ` <span class="ok">and ${used.length - 5} more</span>` : ''}</p>`
      : `<p class="used none">Not used anywhere yet. Pick it on a map's Story tab in the ${labLink('Map lab', 'maps')}, or in the ${labLink('Title lab', 'title')}.</p>`
    const sure = confirming.has(id)
    card.innerHTML = `<div class="head"><input class="name" data-name="${id}" value="${esc(t.name)}" aria-label="Song name" maxlength="40"><div class="btns">`
      + `<button class="primary" data-play="${id}">${playing === id ? '■ Stop' : '▶ Play'}</button>` + outBtns(t.hash)
      + `<button data-edit="${id}" aria-expanded="${editing === id}" title="Replace this song with a new BeepBox link">Edit</button>`
      + (oldVersion(id) ? `<button data-back="${id}" title="Undo the last replacement of this song">Put old version back</button>` : '')
      + `<button class="danger${sure ? ' sure' : ''}" data-remove="${id}">${sure ? 'Really remove?' : 'Remove'}</button></div></div>`
      + (editing === id ? `<div class="edit"><textarea data-editlink rows="1" placeholder="Paste the new BeepBox link" aria-label="New BeepBox link for ${esc(t.name)}">${esc(editText)}</textarea>`
        + '<div class="btns"><button class="primary" data-replace>Replace song</button><button data-cancel>Cancel</button></div>'
        + (editMsg ? `<p class="warn" role="alert">${esc(editMsg)}</p>` : '')
        + '<p class="note">Open it in BeepBox, change it there, then paste the new link here. The name, the channel tags and everywhere it plays stay the same.</p></div>' : '')
      + (swapped?.id === id ? `<p class="done" role="status">${esc(swapped.text)}</p>` : '')
      + `<div class="facts">${facts}</div>${usedHtml}`
      + (typeof i !== 'string' && ENDING.music.theme === id && i.bars <= ENDING.music.outroFrom ? `<p class="warn">The ending finishes on bar ${ENDING.music.outroFrom + 1} of this song, but it has only ${i.bars} bars. Give it at least ${ENDING.music.outroFrom + 1}.</p>` : '')
      + (sure && named.length ? `<p class="warn">${named.map(esc).join(', ')} pick${named.length === 1 ? 's' : ''} this song. ${named.length === 1 ? 'It plays' : 'They play'} the usual song for ${named.length === 1 ? 'its' : 'their'} ground instead until you pick again.</p>` : '')
      + (sure && Object.keys(LIVE).length === 1 ? '<p class="warn">This is the last song. The game needs at least one, so add another before sending.</p>' : '')
    if (typeof i !== 'string') {
      const d = document.createElement('details'); d.dataset.id = id; if (open.has(id)) d.open = true
      d.innerHTML = '<summary>Channels: what swells with the fight</summary>'
      i.channels.forEach((c, ch) => {
        const row = document.createElement('div'); row.className = 'chan'
        row.innerHTML = `<span>Channel ${ch + 1} <span class="ok">${c.drum ? '(drums)' : '(notes)'}</span></span>`
        const seg = document.createElement('span'); seg.className = 'seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', `Channel ${ch + 1} layer`)
        for (const [l, label] of LAYERS) {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', String(layerOf(t, ch) === l))
          b.addEventListener('click', () => {
            for (const k of ['base', 'calm', 'combat'] as LayerName[]) t.layers[k] = t.layers[k].filter(x => x !== ch)
            if (l !== 'off') t.layers[l] = [...t.layers[l], ch].sort((a, b) => a - b)
            touched(); if (playing === id) play(id); else buildThemes()
          })
          seg.appendChild(b)
        }
        row.appendChild(seg); d.appendChild(row)
      })
      const note = document.createElement('p'); note.className = 'note'
      note.textContent = 'Always plays all the time. Calm swells in when it is quiet, Combat when the fighting is close. A new song starts with every channel Always, so it plays at one level until you tag some.'
      d.appendChild(note); card.appendChild(d)
    }
    host.appendChild(card)
  }
  wireOut(host)
  host.querySelectorAll<HTMLElement>('[data-play]').forEach(b => b.addEventListener('click', () => { playing === b.dataset.play ? stop() : play(b.dataset.play!) }))
  host.querySelectorAll<HTMLInputElement>('[data-name]').forEach(inp => inp.addEventListener('change', () => { LIVE[inp.dataset.name!].name = inp.value.trim() || LIVE[inp.dataset.name!].name; touched(); buildThemes() }))
  host.querySelectorAll<HTMLElement>('[data-edit]').forEach(b => b.addEventListener('click', () => openEdit(editing === b.dataset.edit ? null : b.dataset.edit!)))
  host.querySelectorAll<HTMLElement>('[data-back]').forEach(b => b.addEventListener('click', () => putBack(b.dataset.back!)))
  host.querySelector<HTMLTextAreaElement>('[data-editlink]')?.addEventListener('input', e => { editText = (e.target as HTMLTextAreaElement).value; editMsg = ''; host.querySelector('.edit .warn')?.remove() })
  host.querySelector('[data-replace]')?.addEventListener('click', () => replaceSong(editing!))
  host.querySelector('[data-cancel]')?.addEventListener('click', () => openEdit(null))
  host.querySelectorAll<HTMLElement>('[data-remove]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.remove!
    if (!confirming.has(id)) { confirming.add(id); buildThemes(); return }
    confirming.delete(id); if (playing === id) stop(); if (editing === id) editing = null; before.delete(id); delete LIVE[id]; touched(); buildThemes()
  }))
  changedNote()
}

function buildStings() {
  const host = $('stings'); host.innerHTML = ''
  for (const [k, s] of Object.entries(STINGS)) {
    const i = info(s.hash), card = document.createElement('div'); card.className = 'card'
    card.innerHTML = `<div class="head"><b class="name" style="border:0;padding:0">${esc(s.name)}</b><div class="btns"><button data-sting="${k}">▶ Play</button>${outBtns(s.hash)}</div></div>`
      + `<div class="facts">${typeof i === 'string' ? esc(i) : `<span>Length <b>${clock(i.seconds)}</b></span>`}</div>`
    host.appendChild(card)
  }
  wireOut(host)
  host.querySelectorAll<HTMLElement>('[data-sting]').forEach(b => b.addEventListener('click', () => sting((STINGS as any)[b.dataset.sting!].hash)))
}

// ---------------- adding a song ----------------
function slug(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'song' }
$('add').addEventListener('click', () => {
  const msg = $('addmsg'); msg.className = ''
  const hash = hashOf(($('link') as HTMLTextAreaElement).value)
  let i: SongInfo
  try { i = songInfo(bb, hash) } catch (e) { msg.textContent = (e as Error).message; msg.className = 'bad'; return }
  if (Object.values(LIVE).some(t => t.hash === hash)) { msg.textContent = 'That song is already in the list.'; msg.className = 'bad'; return }
  const name = ($('newname') as HTMLInputElement).value.trim() || `Song ${Object.keys(LIVE).length + 1}`
  let id = 'song-' + slug(name); for (let n = 2; LIVE[id] || DEFAULT[id]; n++) id = `song-${slug(name)}-${n}`
  LIVE[id] = { name, hash, layers: { base: i.channels.map((_, ch) => ch), calm: [], combat: [] } }
  ;($('link') as HTMLTextAreaElement).value = ''; ($('newname') as HTMLInputElement).value = ''
  msg.textContent = `Added "${name}" (${clock(i.seconds)}, ${i.channels.length} channels). Every channel is Always, so it plays at one level. Tag channels Calm or Combat below to make it swell with the fight.`
  msg.className = 'ok'; touched(); buildThemes()
  document.querySelector<HTMLDetailsElement>(`details[data-id="${id}"]`)?.setAttribute('open', '')
})

// ---------------- mix, copy, send, reset ----------------
$('copy').addEventListener('click', async () => {
  const lines = ['Music lab (changes from the game):', ...Object.keys(LIVE).filter(k => !DEFAULT[k]).map(k => `Added ${k}: ${LIVE[k].name}`), ...Object.keys(DEFAULT).filter(k => !LIVE[k]).map(k => `Removed ${k}: ${DEFAULT[k].name}`), ...Object.keys(LIVE).filter(k => DEFAULT[k] && DEFAULT[k].hash !== LIVE[k].hash).map(k => `Replaced ${k}: ${LIVE[k].name}`), JSON.stringify(edits())]
  await copySettings(lines.join('\n'))
})
wireSend('music', 'Music lab', () => {
  if (!Object.keys(LIVE).length) { $('copied').textContent = 'The game needs at least one song. Add one before sending.'; return [] }
  return edits()
})
$('reset').addEventListener('click', () => { stop(); LIVE = clone(DEFAULT); confirming.clear(); before.clear(); editing = null; editText = editMsg = ''; swapped = null; touched(); buildThemes(); $('copied').textContent = ''; $('addmsg').textContent = '' })

// one calm <-> combat slider for whichever song is playing
const mixBar = document.createElement('div'); mixBar.className = 'mixer'
mixBar.innerHTML = '<span>Calm</span><input type="range" id="mix" min="0" max="100" value="50" aria-label="Calm to combat"><span>Combat</span><span class="ok">(for the song that is playing)</span>'
$('themes').before(mixBar)
$('mix').addEventListener('input', e => { mix = Number((e.target as HTMLInputElement).value) / 100; director?.setIntensity(mix) })

buildThemes(); buildStings(); guardSliders()
/** A link from another lab names a song: bring its card into view. */
function showSong([id]: string[]) {
  const card = id ? document.getElementById('song-' + id) : null; if (!card) return
  card.scrollIntoView({ block: 'center' }); card.classList.add('here'); setTimeout(() => card.classList.remove('here'), 2500)
}
showSong(labOpen()); onLabOpen(showSong)
window.addEventListener('pagehide', () => director?.stop())
