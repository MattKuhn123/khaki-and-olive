// The charity lab: every setting in src/data/charity.ts (tab name, paragraph, button words, link),
// applied live to the real game's charity tab in a phone frame and a laptop frame. Send to game or Copy settings.
import './ui/pack' // first: keeps each pack's saves apart (ui/pack.ts)
import { CHARITY, charityDefaults, charityLink, type CharitySettings } from './data/charity'
import { mountLabNav } from './ui/lab-nav'
import { wireSend } from './ui/lab-send'
mountLabNav('charity')

const $ = (id: string) => document.getElementById(id)!
const SAVE = 'kao-charitylab'
type Key = keyof CharitySettings
const KEYS: Key[] = ['show', 'tab', 'icon', 'title', 'text', 'button', 'url']

// ---------------- settings: get, set, diff ----------------
let S: CharitySettings = charityDefaults()
try { const saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (saved) for (const k of KEYS) if (k in saved && typeof saved[k] === typeof S[k]) (S as any)[k] = saved[k] } catch (_) { /* */ }
const isChanged = (k: Key) => S[k] !== CHARITY[k]
function diff(): Partial<CharitySettings> { const out: any = {}; for (const k of KEYS) if (isChanged(k)) out[k] = S[k]; return out }

// ---------------- the controls ----------------
function build() {
  const show = $('c-show') as HTMLInputElement
  show.checked = S.show; show.onchange = () => { S.show = show.checked; changed() }
  for (const k of KEYS) {
    if (k === 'show') continue
    const i = $('c-' + k) as HTMLInputElement | HTMLTextAreaElement
    i.value = S[k] as string; i.oninput = () => { (S as any)[k] = i.value; changed() }
  }
  marks()
}
function marks() {
  document.querySelectorAll<HTMLElement>('[data-path]').forEach(r => r.classList.toggle('changed', isChanged(r.dataset.path as Key)))
  const link = charityLink(S.url), note = $('urlNote')
  note.className = link ? 'ok' : 'bad'
  note.textContent = link ? 'The button shows in the game.' : S.url.trim() ? 'No button yet: the link must be a full address starting https://' : 'No button yet: the tab shows only the words until a link is set.'
  ;($('tryLink') as HTMLButtonElement).disabled = !link
}
function changed() {
  marks(); $('copied').textContent = ''
  send({ charity: S })
  try { localStorage.setItem(SAVE, JSON.stringify(diff())) } catch (_) { /* */ }
}
$('tryLink').addEventListener('click', () => { const l = charityLink(S.url); if (l) window.open(l, '_blank', 'noopener') })

// ---------------- the frames ----------------
const PHONES: [string, number, number][] = [['iPhone 13 · 390×844', 390, 844], ['iPhone SE · 375×667', 375, 667], ['Big Android · 412×915', 412, 915], ['Small · 320×568', 320, 568]]
const LAPTOPS: [string, number, number][] = [['1366×768', 1366, 768], ['1280×650 (short)', 1280, 650], ['1920×1080', 1920, 1080], ['1024×700 (small)', 1024, 700]]
const fill = (sel: HTMLSelectElement, list: [string, number, number][]) => { sel.innerHTML = list.map((l, i) => `<option value="${i}">${l[0]}</option>`).join('') }
fill($('phoneSize') as HTMLSelectElement, PHONES); fill($('lapSize') as HTMLSelectElement, LAPTOPS)
const phone = $('phone') as HTMLIFrameElement, lap = $('lap') as HTMLIFrameElement
phone.src = '../play/index.html?charitylab'; lap.src = '../play/index.html?charitylab'
function layout() {
  const [, pw, ph] = PHONES[+($('phoneSize') as HTMLSelectElement).value], [, lw, lh] = LAPTOPS[+($('lapSize') as HTMLSelectElement).value]
  const view = ($('view') as HTMLSelectElement).value
  $('phoneFrame').hidden = view === 'lap'; $('lapFrame').hidden = view === 'phone'
  const area = $('frames').getBoundingClientRect(), availH = area.height - 30, availW = area.width - 16 - 24
  const ps = view === 'lap' ? 1 : Math.min(view === 'phone' ? 2 : 1, availH / ph, (availW * (view === 'phone' ? 1 : 0.36)) / pw)
  const ls = Math.min(1, availH / lh, (availW - (view === 'both' ? pw * ps : 0)) / lw)
  const fit = (scr: HTMLElement, fr: HTMLIFrameElement, w: number, h: number, s: number) => {
    fr.style.width = w + 'px'; fr.style.height = h + 'px'; fr.style.transform = `scale(${s})`
    scr.style.width = Math.round(w * s) + 12 + 'px'; scr.style.height = Math.round(h * s) + 12 + 'px'
  }
  fit($('phoneScreen'), phone, pw, ph, ps); fit($('lapScreen'), lap, lw, lh, ls)
  $('phoneCap').textContent = `Phone · ${Math.round(ps * 100)}%`; $('lapCap').textContent = `Laptop · ${Math.round(ls * 100)}%`
}
;['view', 'phoneSize', 'lapSize'].forEach(id => $(id).addEventListener('change', layout))
window.addEventListener('resize', layout)
function send(msg: any) { for (const f of [phone, lap]) f.contentWindow?.postMessage(JSON.parse(JSON.stringify(msg)), '*') }
// each frame says when it's ready; give it the current settings
window.addEventListener('message', e => { if (e.data?.charityReady) (e.source as Window)?.postMessage(JSON.parse(JSON.stringify({ charity: S })), '*') })

// ---------------- send / copy / reset ----------------
wireSend('charity', 'Charity lab', () => Object.entries(diff()).map(([k, value]) => ({ file: 'src/data/charity.ts', path: ['CHARITY', k], value })))
$('copy').addEventListener('click', async () => {
  const d = diff(), text = Object.keys(d).length ? 'Charity lab (changes from the game):\n' + JSON.stringify(d, null, 2) : 'Charity lab: no changes.'
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
$('reset').addEventListener('click', () => { S = charityDefaults(); build(); changed() })

build(); layout()
;(window as any).__charity = { get S() { return S }, diff }
