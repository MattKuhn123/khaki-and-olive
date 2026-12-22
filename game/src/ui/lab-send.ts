// "Send to game": the button every lab has next to Copy settings. It opens a new GitHub issue
// with the lab's changes already filled in; Matt presses Submit and the "Lab settings to the game"
// GitHub Action writes them into the data files, runs the rulebook tests, rebuilds the pages and,
// when the tests pass, merges them. The issue gets a comment either way. Nothing secret lives here: the issue is
// filed under whoever is signed in to GitHub, and the Action only acts on the repo owner's issues.
//
// Each lab turns its changes into edits: which data file, the path to the value, the new value.
// scripts/lab-patch.ts does the writing; see there for the rules.

import { PACK } from './pack'

export interface Edit { file: string; path: (string | number)[]; value: unknown; wrap?: string }

export const REPO = 'MattKuhn123/khaki-and-olive'
/** Issue titles start with this; the Action ignores other issues. */
export const SEND_TITLE = 'Lab settings'
/** The README's address; `section` is a heading's anchor, e.g. 'copy-settings' or 'units-lab'. */
export const readme = (section = '') => `https://github.com/${REPO}#${section}`

/** A lab's Copy settings button: the changes go on the clipboard (or into the lab's text box when the
 *  clipboard is blocked), with a link to the README section that says what they're for. */
export async function copySettings(text: string, status = 'copied', box = 'copytext') {
  const out = document.getElementById(status)!
  let lead = 'Copied. For what to do with it, see '
  try { await navigator.clipboard.writeText(text) } catch (_) {
    const ta = document.getElementById(box) as HTMLTextAreaElement
    ta.hidden = false; ta.value = text; ta.select()
    lead = 'Copy the text below. For what to do with it, see '
  }
  const a = document.createElement('a')
  a.href = readme('copy-settings'); a.style.color = 'inherit'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Copy settings in the README'
  out.replaceChildren(lead, a, '.')
}

/** Past this, GitHub may cut the link short, so the changes go on the clipboard instead. */
export const MAX_URL = 7500

/** A dotted lab key such as 'sounds.rifle.layers.0.freq' as a path under `root`; list positions become numbers. */
export const keyPath = (root: string, dotted: string): (string | number)[] =>
  [root, ...dotted.split('.').map(k => /^\d+$/.test(k) ? Number(k) : k)]

/** Edits for a { 'a.b.c': value } list of changed keys under one exported object. */
export const keyEdits = (file: string, root: string, changes: Record<string, unknown>): Edit[] =>
  Object.entries(changes).map(([k, value]) => ({ file, path: keyPath(root, k), value }))

/** The smallest edits that turn `was` into `now` under `path`: down into lists of the same length
 *  and into objects, so moving one rock sends its x and y, not the whole cover list (which is too
 *  long for the issue link). Items taken out of a list or added at its end go one by one;
 *  anything else that changes a list's length sends the whole list. */
export function smallEdits(file: string, path: (string | number)[], now: unknown, was: unknown): Edit[] {
  if (JSON.stringify(now) === JSON.stringify(was)) return []
  const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  if (Array.isArray(now) && Array.isArray(was)) {
    // the shortest of: the whole list; item by item (same length); items taken out (last first,
    // so the positions still hold) plus new items at the end
    const size = (e: Edit[]) => JSON.stringify(e).length
    let best: Edit[] = [{ file, path, value: now }]
    if (now.length === was.length) { const each = now.flatMap((x, i) => smallEdits(file, [...path, i], x, was[i])); if (size(each) < size(best)) best = each }
    const gone: number[] = []; let j = 0
    for (let i = 0; i < was.length; i++) { if (j < now.length && JSON.stringify(was[i]) === JSON.stringify(now[j])) j++; else gone.push(i) }
    const outIn: Edit[] = [...gone.reverse().map(i => ({ file, path: [...path, i], value: null })), ...now.slice(j).map((v, k) => ({ file, path: [...path, j + k], value: v }))]
    return size(outIn) < size(best) ? outIn : best
  }
  if (obj(now) && obj(was)) {
    const keys = [...new Set([...Object.keys(was), ...Object.keys(now)])]
    return keys.flatMap(k => now[k] === undefined ? (was[k] === undefined ? [] : [{ file, path: [...path, k], value: null }]) : smallEdits(file, [...path, k], now[k], was[k]))
  }
  return [{ file, path, value: now }]
}

/** Edits for a whole exported list (a path of just its name, which the writer can't replace in one
 *  go): item by item, then items added at the end or taken off it. */
export function listEdits(file: string, name: string, now: unknown[], was: unknown[]): Edit[] {
  const out: Edit[] = []
  for (let i = 0; i < Math.min(now.length, was.length); i++) out.push(...smallEdits(file, [name, i], now[i], was[i]))
  for (let i = was.length; i < now.length; i++) out.push({ file, path: [name, i], value: now[i] })
  for (let i = was.length - 1; i >= now.length; i--) out.push({ file, path: [name, i], value: null })
  return out
}

/** Fence label of a packed send: the changes as deflated JSON in base64url, so a big map change
 *  (a whole new map packs to about 3,000 characters) still fits in the issue link. */
export const PACKED = 'lab-send-packed'

const b64url = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
/** JSON text deflated and written in link-safe letters. */
export async function pack(json: string): Promise<string> {
  const t = new CompressionStream('deflate-raw'), w = t.writable.getWriter()
  w.write(new TextEncoder().encode(json)).catch(() => {}); w.close().catch(() => {})
  const packed = b64url(new Uint8Array(await new Response(t.readable).arrayBuffer()))
  // wrapped so GitHub shows it as a block, not one endless line
  return packed.replace(/.{1,100}/g, '$&\n').trimEnd()
}

/** Word files a pack doesn't copy: it lists only the lines it changes, in pack-words.ts, over the army men game's. */
export const PACK_WORDS: Record<string, [string, string]> = { 'src/data/lines.ts': ['LINES', 'LINES_CHANGES'], 'src/data/ui-text.ts': ['UI', 'UI_CHANGES'] }
/** Where an edit of a game data file goes in a pack: the pack's own copy of the file, or for wording, its pack-words.ts. */
export function packEdit(e: Edit, inPack: string): Edit {
  const w = PACK_WORDS[e.file]
  if (w && e.path[0] === w[0]) return { ...e, file: `src/packs/${inPack}/pack-words.ts`, path: [w[1], ...e.path.slice(1)] }
  return { ...e, file: e.file.replace(/^src\/data\//, `src/packs/${inPack}/`) }
}

/** The issue for these edits: its title, body and the link that opens it pre-filled. Readable JSON
 *  when it fits the link, else packed; only past that do the changes go on the clipboard. */
export async function issueFor(lab: string, labName: string, edits: Edit[], inPack = PACK) {
  // in a pack, the changes go into the pack's own copy of each data file, and each lab's latest send counts per pack
  if (inPack) { edits = edits.map(e => packEdit(e, inPack)); lab = `${lab}@${inPack}`; labName = `${labName} (${inPack} pack)` }
  // which version of each file this page was built from: the game may have moved on while the lab was open
  const have = (globalThis as { __DATA_FILES__?: Record<string, string> }).__DATA_FILES__ ?? {}
  const from = Object.fromEntries([...new Set(edits.map(e => e.file))].filter(f => have[f]).map(f => [f, have[f]]))
  const patch = Object.keys(from).length ? { lab, from, edits } : { lab, edits }
  const n = edits.length
  const title = `${SEND_TITLE}: ${labName}, ${n} change${n === 1 ? '' : 's'}`
  const json = (indent?: number) => JSON.stringify(patch, null, indent)
  const intro = `Sent from the **${labName}**. Press **Submit new issue** and in a few minutes these changes are in the game, if the tests pass. This issue gets a comment that says so.`
  const link = (body: string) => `https://github.com/${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
  const packed = '```' + PACKED + '\n' + await pack(json()) + '\n```'
  // one item a line reads best; packed tight it fits about twice as much; packed (unreadable, the pull request lists each change) far more
  const blocks = ['```json\n' + json(1) + '\n```', '```json\n' + json() + '\n```', packed]
  for (const block of blocks) { const full = link(intro + '\n\n' + block); if (full.length <= MAX_URL) return { title, block, url: full, onClipboard: false } }
  return { title, block: packed, url: link(intro + '\n\n**Paste the changes from your clipboard below this line, then Submit.** (If you copied something else since, go back to the lab and press Send to game again.)\n\n'), onClipboard: true }
}

/** Hook up a lab's Send to game button. `edits` gives the lab's current changes. */
export function wireSend(lab: string, labName: string, edits: () => Edit[], button = 'send', status = 'copied') {
  const out = document.getElementById(status)!
  document.getElementById(button)!.addEventListener('click', async () => {
    const list = edits()
    if (!list.length) { out.textContent = 'No changes to send: this lab matches the game.'; return }
    // open the tab now, while the tap still counts: phones block a tab opened after waiting
    const tab = window.open('about:blank', '_blank')
    const it = await issueFor(lab, labName, list)
    if (it.onClipboard) {
      try { await navigator.clipboard.writeText(it.block) } catch (_) {
        tab?.close()
        out.textContent = "Too many changes for one send and the clipboard is blocked here. Use Copy settings instead (see Copy settings in the README)."
        return
      }
    }
    if (tab) { tab.opener = null; tab.location.href = it.url } else window.open(it.url, '_blank', 'noopener')
    out.textContent = it.onClipboard
      ? 'Too many changes to fit in the link, so they are on your clipboard. Paste them into the GitHub issue before you press Submit, and don\'t press Copy settings in between.'
      : 'GitHub opened with your changes. Press Submit there. If the tests pass, the changes are in the game a few minutes later; the issue says so.'
  })
}
