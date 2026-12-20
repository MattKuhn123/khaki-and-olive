// The menus lab: every word of the menus and screens in src/data/ui-text.ts as a text box, with where it
// shows (src/data/ui-info.ts) and a preview of how it will read. Send to game writes the new wording
// into ui-text.ts; Copy settings gives it to paste to Claude.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { UI, richHtml } from './data/ui-text'
import { line } from './data/lines'
import { UI_BLANK_HELP, UI_INFO, UI_SAMPLE, noteBlanks, noteWhen } from './data/ui-info'
import { mountLabNav } from './ui/lab-nav'
import { wireSend } from './ui/lab-send'
mountLabNav('menus')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-menuslab'
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

interface Row { g: string; k: string; when: string; blanks: string[]; was: string }
const ROWS: Row[] = Object.entries(UI_INFO).flatMap(([g, G]) => Object.entries(G.lines).map(([k, n]) => ({
  g, k, when: noteWhen(n), blanks: noteBlanks(n), was: (UI as any)[g][k] as string,
})))
const id = (r: Row) => `${r.g}.${r.k}`
let now: Record<string, string> = {}
try { const saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (saved && typeof saved === 'object') now = saved } catch (_) { /* */ }
for (const k of Object.keys(now)) if (!ROWS.some(r => id(r) === k)) delete now[k]
const textOf = (r: Row) => now[id(r)] ?? r.was
const changed = (r: Row) => id(r) in now && now[id(r)] !== r.was
const diff = () => Object.fromEntries(ROWS.filter(changed).map(r => [id(r), now[id(r)]]))
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(diff())) } catch (_) { /* */ } }
const blanksIn = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1])
const long = (r: Row) => r.was.length > 90

/** Only the blanks the game gives this word are filled, so a wrong one shows as it would in the game. */
const filled = (r: Row, t = textOf(r)) => richHtml(line(t, Object.fromEntries(r.blanks.map(b => [b, UI_SAMPLE[b]]))))

function rowHtml(r: Row): string {
  const input = long(r)
    ? `<textarea class="tx" spellcheck="true" aria-label="${esc(r.when)}">${esc(textOf(r))}</textarea>`
    : `<input class="tx" type="text" spellcheck="true" value="${esc(textOf(r))}" aria-label="${esc(r.when)}">`
  return `<div class="ln" data-id="${id(r)}">
    <span class="dot"></span>
    <div class="when">${esc(r.when)}<small>${esc(id(r))}</small></div>
    <div class="ed">
      ${input}
      ${r.blanks.length ? `<div class="blanks">Blanks: ${r.blanks.map(b => `<button type="button" data-b="${esc(b)}" title="${esc(UI_BLANK_HELP[b] ?? '')}">{${esc(b)}}</button>`).join('')}<span>${r.blanks.map(b => `${esc(b)} = ${esc(UI_BLANK_HELP[b] ?? '')}`).join(' · ')}</span></div>` : ''}
      <div class="warn" hidden></div>
      <div class="pv"></div>
      <div class="was" hidden>In the game now: <s></s></div>
    </div>
    <div class="acts"><button type="button" class="undo" title="Back to what the game says now">↺</button></div>
  </div>`
}

function paint(el: HTMLElement, r: Row) {
  const t = textOf(r), bad = blanksIn(t).filter(b => !r.blanks.includes(b))
  el.classList.toggle('changed', changed(r))
  el.classList.toggle('bad', bad.length > 0 || !t.trim())
  const w = el.querySelector<HTMLElement>('.warn')!
  w.hidden = !bad.length && !!t.trim()
  w.textContent = !t.trim() ? 'Empty: the game would show nothing here.' : bad.length ? `The game doesn't fill ${bad.map(b => `{${b}}`).join(', ')} here: it would show as typed.` : ''
  el.querySelector('.pv')!.innerHTML = `<span class="paper">${filled(r)}</span>`
  const was = el.querySelector<HTMLElement>('.was')!; was.hidden = !changed(r); was.querySelector('s')!.textContent = r.was
}

function build() {
  const q = ($('find') as HTMLInputElement).value.trim().toLowerCase(), only = ($('onlyChanged') as HTMLInputElement).checked
  const show = (r: Row) => (!only || changed(r)) && (!q || (textOf(r) + ' ' + r.was + ' ' + r.when + ' ' + id(r)).toLowerCase().includes(q))
  $('list').innerHTML = Object.entries(UI_INFO).map(([g, G]) => {
    const rows = ROWS.filter(r => r.g === g && show(r))
    return rows.length ? `<section class="grp" id="g-${g}"><header><h3>${esc(G.title)}</h3><p>${esc(G.note)}</p></header>${rows.map(rowHtml).join('')}</section>` : ''
  }).join('') || '<p class="note" style="padding:20px 0">No words match.</p>'
  $('list').querySelectorAll<HTMLElement>('.ln').forEach(el => {
    const r = ROWS.find(x => id(x) === el.dataset.id)!, input = el.querySelector<HTMLInputElement | HTMLTextAreaElement>('.tx')!
    paint(el, r)
    input.addEventListener('input', () => { now[id(r)] = input.value; if (input.value === r.was) delete now[id(r)]; paint(el, r); nav(); save(); $('copied').textContent = '' })
    el.querySelectorAll<HTMLButtonElement>('.blanks button').forEach(b => b.addEventListener('click', () => {
      const s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? s, ins = `{${b.dataset.b}}`
      input.value = input.value.slice(0, s) + ins + input.value.slice(e); input.focus(); input.setSelectionRange(s + ins.length, s + ins.length)
      input.dispatchEvent(new Event('input'))
    }))
    el.querySelector('.undo')!.addEventListener('click', () => { delete now[id(r)]; input.value = r.was; paint(el, r); nav(); save() })
  })
  nav()
}
function nav() {
  $('nav').innerHTML = Object.entries(UI_INFO).map(([g, G]) => {
    const rows = ROWS.filter(r => r.g === g), n = rows.filter(changed).length
    return `<a href="#g-${g}">${esc(G.title)}<small>${n ? `<b>${n} changed</b> · ` : ''}${rows.length}</small></a>`
  }).join('')
}

// ---------------- send / copy / reset ----------------
wireSend('menus', 'Menus lab', () => ROWS.filter(changed).map(r => ({ file: 'src/data/ui-text.ts', path: ['UI', r.g, r.k], value: now[id(r)] })))
$('copy').addEventListener('click', async () => {
  const d = diff(), text = Object.keys(d).length ? 'Menus lab (changes from the game, UI in src/data/ui-text.ts):\n' + JSON.stringify(d, null, 2) : 'Menus lab: no changes.'
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => { now = {}; save(); build() })
;['find', 'onlyChanged'].forEach(k => $(k).addEventListener('input', build))

build()
;(window as any).__menus = { get now() { return now }, diff, ROWS }
