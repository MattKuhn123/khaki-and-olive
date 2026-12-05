// "Send to game": the button every lab has next to Copy settings. It opens a new GitHub issue
// with the lab's changes already filled in; Matt presses Submit and the "Lab settings to the game"
// GitHub Action writes them into the data files, runs the rulebook tests, rebuilds the pages and
// pushes the "lab-settings" branch, then comments an Open pull request link (or adds to the open PR). Nothing secret lives here: the issue is
// filed under whoever is signed in to GitHub, and the Action only acts on the repo owner's issues.
//
// Each lab turns its changes into edits: which data file, the path to the value, the new value.
// scripts/lab-patch.ts does the writing; see there for the rules.

export interface Edit { file: string; path: (string | number)[]; value: unknown; wrap?: string }

export const REPO = 'MattKuhn123/khaki-and-olive'
/** Issue titles start with this; the Action ignores other issues. */
export const SEND_TITLE = 'Lab settings'
/** Past this, GitHub may cut the link short, so the changes go on the clipboard instead. */
export const MAX_URL = 7500

/** Where each mission's own settings sit: its file and the name of the object it exports. */
export const MISSION_SOURCE: Record<string, { file: string; name: string }> = {
  sandbox: { file: 'src/missions/sandbox.ts', name: 'sandbox' },
  frost: { file: 'src/missions/frostbite.ts', name: 'frostbite' },
}

/** A dotted lab key such as 'sounds.rifle.layers.0.freq' as a path under `root`; list positions become numbers. */
export const keyPath = (root: string, dotted: string): (string | number)[] =>
  [root, ...dotted.split('.').map(k => /^\d+$/.test(k) ? Number(k) : k)]

/** Edits for a { 'a.b.c': value } list of changed keys under one exported object. */
export const keyEdits = (file: string, root: string, changes: Record<string, unknown>): Edit[] =>
  Object.entries(changes).map(([k, value]) => ({ file, path: keyPath(root, k), value }))

/** The issue for these edits: its title, body and the link that opens it pre-filled. */
export function issueFor(lab: string, labName: string, edits: Edit[]) {
  const n = edits.length
  const title = `${SEND_TITLE}: ${labName}, ${n} change${n === 1 ? '' : 's'}`
  const block = '```json\n' + JSON.stringify({ lab, edits }, null, 1) + '\n```'
  const intro = `Sent from the **${labName}**. Press **Submit new issue** and in a few minutes this issue gets a link to the pull request with these changes. Merge it to put them in the game.`
  const link = (body: string) => `https://github.com/${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
  const full = link(intro + '\n\n' + block)
  if (full.length <= MAX_URL) return { title, block, url: full, onClipboard: false }
  return { title, block, url: link(intro + '\n\nThe changes are on your clipboard: paste them under this line.\n\n'), onClipboard: true }
}

/** Hook up a lab's Send to game button. `edits` gives the lab's current changes. */
export function wireSend(lab: string, labName: string, edits: () => Edit[], button = 'send', status = 'copied') {
  const out = document.getElementById(status)!
  document.getElementById(button)!.addEventListener('click', async () => {
    const list = edits()
    if (!list.length) { out.textContent = 'No changes to send: this lab matches the game.'; return }
    const it = issueFor(lab, labName, list)
    if (it.onClipboard) {
      try { await navigator.clipboard.writeText(it.block) } catch (_) { out.textContent = "Too many changes for a link and the clipboard is blocked here. Use Copy settings and paste them to Claude."; return }
    }
    window.open(it.url, '_blank', 'noopener')
    out.textContent = it.onClipboard
      ? 'GitHub opened. Paste into the issue (the changes are on your clipboard), then Submit. The issue gets a pull request link in a few minutes.'
      : 'GitHub opened with your changes. Press Submit there; the issue gets a pull request link in a few minutes.'
  })
}
