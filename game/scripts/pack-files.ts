// Making and filling packs (packs.ts) from Send to game. Used by scripts/apply-lab.ts.
// A pack holds only the data files it changes. The first time a lab sends a change for a file the
// pack doesn't have yet, the army men copy is taken as its starting point (copyToPack), with its
// imports pointed back at the game so it still compiles from the pack's folder.
// New pack (the lab bar's "+ New pack"): the theme from the chosen starting look, its own campaign
// (one chapter: the Sandbox map to practise on, then a slot in planning) and only the Sandbox map.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { PACK_NAME } from '../packs'
import { CAMPAIGNS, type Campaign } from '../src/data/briefings'
import { MAPS } from '../src/data/maps'
import { THEME } from '../src/data/theme'
import { THEME_PRESETS } from '../src/data/theme-presets'
import { listEdits, smallEdits, type Edit } from '../src/ui/lab-send'
import { applyEdit, type Change } from './lab-patch'

export const PACK_FILE = /^src\/packs\/([a-z][a-z0-9]{1,19})\/([\w-]+\.ts)$/

/** A data file's text as a pack's copy: imports of './x' and '../x' rewritten from the pack's folder. */
export function packCopyText(text: string): string {
  return text.replace(/((?:from\s+|import\()['"])(\.\.?)\/([^'"]+['"])/g, (_, a, dots, rest) => a + (dots === '.' ? '../../data/' : '../../') + rest)
}

/** Give a pack its own copy of a data file, unless it has one. Returns true when it was made. */
export function copyToPack(file: string, root = '.'): boolean {
  const m = PACK_FILE.exec(file); if (!m) return false
  const to = `${root}/${file}`, from = `${root}/src/data/${m[2]}`
  if (existsSync(to)) return false
  if (!existsSync(from)) throw new Error(`The game has no data file ${m[2]} to start the ${m[1]} pack's copy from.`)
  mkdirSync(dirname(to), { recursive: true })
  writeFileSync(to, packCopyText(readFileSync(from, 'utf8')))
  return true
}

/** The campaign a new pack starts with. */
export const NEW_CAMPAIGN: Campaign[] = [{ tab: 'Chapter 1', title: 'First chapter', line: 'Name this chapter in the campaign lab.', slots: [{ mission: 'sandbox', where: 'Practice ground' }, { plan: '' }] }]

/** Make a new pack: its folder, theme (from a starting look), campaign and maps. Returns the changes made. */
export function makePack(name: string, look: string, root = '.'): Change[] {
  if (!PACK_NAME.test(name)) throw new Error(`A pack's name is 2 to 20 lower-case letters or digits, starting with a letter, not "${name}".`)
  if (existsSync(`${root}/src/packs/${name}`)) throw new Error(`There is already a pack called ${name}.`)
  const preset = (THEME_PRESETS as Record<string, typeof THEME>)[look]
  if (!preset) throw new Error(`There is no starting look called ${look}.`)
  const dir = `src/packs/${name}`
  const edits: Edit[] = [
    ...smallEdits(`${dir}/theme.ts`, ['THEME'], preset, THEME),
    ...listEdits(`${dir}/briefings.ts`, 'CAMPAIGNS', NEW_CAMPAIGN, CAMPAIGNS),
    { file: `${dir}/maps.ts`, path: ['MAPS', 'custom'], value: MAPS.custom.filter(m => m.id === 'sandbox') },
  ]
  const texts = new Map<string, string>(), changes: Change[] = []
  for (const f of ['theme.ts', 'briefings.ts', 'maps.ts']) { copyToPack(`${dir}/${f}`, root); texts.set(`${dir}/${f}`, readFileSync(`${root}/${dir}/${f}`, 'utf8')) }
  for (const e of edits) { const r = applyEdit(texts.get(e.file)!, e); texts.set(e.file, r.text); changes.push(r.change) }
  for (const [f, t] of texts) writeFileSync(`${root}/${f}`, t)
  return [{ file: dir, path: `new pack ${name}`, was: null, now: `started from the ${look} look` }, ...changes.filter(c => c.path.startsWith('THEME.panel'))]
}
