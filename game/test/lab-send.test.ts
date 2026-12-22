// How lab changes reach the game. Every lab's Send to game button opens a GitHub issue holding
// its changes; a GitHub Action writes them into the data files (scripts/lab-patch.ts), runs these
// rules, rebuilds the pages and opens a pull request. These rules check the writing part.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { applyEdit, code, readPatch } from '../scripts/lab-patch'
import { BRIEFINGS, CAMPAIGNS, type Campaign } from '../src/data/briefings'
import { HUD } from '../src/data/hud'
import { LINES } from '../src/data/lines'
import { UI } from '../src/data/ui-text'
import { TITLE } from '../src/data/title'
import { CINEMATICS } from '../src/data/cinematics'
import { THEME } from '../src/data/theme'
import { CHARITY } from '../src/data/charity'
import { BIOMES } from '../src/data/biomes'
import { LOOK } from '../src/data/look'
import { MAPS } from '../src/data/maps'
import { POWERS } from '../src/data/powers'
import { MASTER, RADIO, SOUNDS } from '../src/data/sounds'
import { STATS } from '../src/data/stats'
import * as GEARS from '../src/data/gear'
import { issueFor, MAX_URL, listEdits, smallEdits, PACKED, type Edit } from '../src/ui/lab-send'
import { RANGE } from './test-range'

const FILE = 'src/data/x.ts'
const put = (text: string, path: (string | number)[], value: unknown, wrap?: string) => applyEdit(text, { file: FILE, path, value, wrap }).text

describe('Lab changes: writing them into the data files', () => {
  it('a changed number is swapped in place; the comments and other values around it stay', () => {
    const src = `export const S = {\n  // how fast\n  speed: 26, // px/s\n  hp: 100,\n}\n`
    expect(put(src, ['S', 'speed'], 30)).toBe(`export const S = {\n  // how fast\n  speed: 30, // px/s\n  hp: 100,\n}\n`)
  })
  it('a list position one past the end adds a new last item; null at a position takes that item out', () => {
    const src = `export const M = {\n  short: [1, 2, 3],\n  rocks: [\n    { x: 1 },\n    { x: 2 },\n    { x: 3 },\n  ],\n}\n`
    let out = put(src, ['M', 'short', 3], 4)
    expect(out).toContain('short: [1, 2, 3, 4]')
    out = put(out, ['M', 'rocks', 3], { x: 4 })
    expect(out).toContain('    { x: 3 },\n    { x: 4 },\n  ],')
    out = put(put(out, ['M', 'rocks', 1], null), ['M', 'short', 3], null)
    expect(out).toBe(`export const M = {\n  short: [1, 2, 3],\n  rocks: [\n    { x: 1 },\n    { x: 3 },\n    { x: 4 },\n  ],\n}\n`)
  })
  it('nested keys, list positions and kit({ ... }) calls are followed down to the value', () => {
    const src = `export const L = {\n  kits: { rifle: kit({ hat: 'pot', gun: 'rifle' }) },\n  layers: [{ f: 1 }, { f: 2 }],\n}\n`
    const out = put(put(src, ['L', 'kits', 'rifle', 'hat'], 'shako'), ['L', 'layers', 1, 'f'], 9)
    expect(out).toContain(`kit({ hat: 'shako', gun: 'rifle' })`)
    expect(out).toContain(`[{ f: 1 }, { f: 9 }]`)
  })
  it('a key the file does not have yet is added at the end of its object, in the file\'s own style', () => {
    expect(put(`export const S = {\n  a: 1,\n  b: 2,\n}\n`, ['S', 'c'], 3)).toBe(`export const S = {\n  a: 1,\n  b: 2,\n  c: 3,\n}\n`)
    expect(put(`export const S = {\n  a: 1,\n  b: 2\n}\n`, ['S', 'c'], 3)).toBe(`export const S = {\n  a: 1,\n  b: 2,\n  c: 3\n}\n`)
    expect(put(`export const S = { t: { a: 1 } }\n`, ['S', 't', 'b'], 'x')).toBe(`export const S = { t: { a: 1, b: 'x' } }\n`)
    expect(put(`export const S = { m: { a: 1 } }\n`, ['S', 'new', 'deep'], 2)).toBe(`export const S = { m: { a: 1 }, new: { deep: 2 } }\n`)
  })
  it('a type note such as `{} as Record<...>` is kept when the value inside it is replaced', () => {
    expect(put(`export const L = {\n  icons: {} as Record<string, I>,\n}\n`, ['L', 'icons'], { tank: { shape: 'pill' } }))
      .toBe(`export const L = {\n  icons: { tank: { shape: 'pill' } } as Record<string, I>,\n}\n`)
  })
  it('null removes a key (the powers lab uses it when a power switches between timer and command points)', () => {
    expect(put(`export const S = {\n  a: 1,\n  b: 2,\n  c: 3,\n}\n`, ['S', 'b'], null)).toBe(`export const S = {\n  a: 1,\n  c: 3,\n}\n`)
    expect(put(`export const S = { p: { a: 1, b: 2 } }\n`, ['S', 'p', 'b'], null)).toBe(`export const S = { p: { a: 1 } }\n`)
  })
  it('a new soldier type is written as kit({ ... }) so it gets every default', () => {
    expect(put(`export const L = {\n  kits: {\n    mg: kit({ gun: 'heavy' }),\n  },\n}\n`, ['L', 'kits', 'sniper'], { gun: 'rifle' }, 'kit'))
      .toContain(`    sniper: kit({ gun: 'rifle' }),\n`)
  })
  it('long values break over lines; short ones stay on one line; text uses single quotes', () => {
    expect(code({ a: 1, b: "it's" })).toBe(`{ a: 1, b: 'it\\'s' }`)
    expect(code(Array.from({ length: 30 }, (_, i) => ({ x: i * 100, y: i * 50 }))).split('\n').length).toBeGreaterThan(30)
  })
  it('only the data files can be changed: src/data and src/missions', () => {
    const body = (file: string) => '```json\n' + JSON.stringify({ lab: 'x', edits: [{ file, path: ['A', 'b'], value: 1 }] }) + '\n```'
    expect(() => readPatch(body('src/data/stats.ts'))).not.toThrow()
    expect(() => readPatch(body('src/missions/custom.ts'))).not.toThrow()
    for (const bad of ['src/sim/sim.ts', '../.github/workflows/rebuild.yml', 'src/data/../sim/sim.ts', 'package.json']) expect(() => readPatch(body(bad))).toThrow()
  })
  it('the changes are read from the issue\'s json block, or from a bare paste of the json', () => {
    const p = { lab: 'hud', edits: [{ file: 'src/data/hud.ts', path: ['HUD', 'radio', 'fontSize'], value: 12 }] }
    expect(readPatch('Sent from the HUD lab.\n\n```json\n' + JSON.stringify(p, null, 1) + '\n```\n')).toEqual(p)
    expect(readPatch('pasted:\n' + JSON.stringify(p))).toEqual(p)
  })
})

/** Every value a lab can hand back: walk down plain objects, stop at lists and plain values. */
function settings(o: any, path: (string | number)[], out: (string | number)[][] = []): (string | number)[][] {
  for (const k of Object.keys(o)) {
    if (Object.getOwnPropertyDescriptor(o, k)?.get) continue // worked out in code, not a setting
    const v = o[k], p = [...path, k]
    if (v && typeof v === 'object' && !Array.isArray(v)) settings(v, p, out)
    else out.push(p)
  }
  return out
}
const ROOTS: [string, string, unknown][] = [
  ['src/data/stats.ts', 'STATS', STATS], ['src/data/look.ts', 'LOOK', LOOK], ['src/data/hud.ts', 'HUD', HUD], ['src/data/title.ts', 'TITLE', TITLE], ['src/data/cinematics.ts', 'CINEMATICS', CINEMATICS], ['src/data/charity.ts', 'CHARITY', CHARITY], ['src/data/biomes.ts', 'BIOMES', BIOMES],
  ['src/data/powers.ts', 'POWERS', POWERS], ['src/data/maps.ts', 'MAPS', MAPS], ['src/data/briefings.ts', 'BRIEFINGS', BRIEFINGS],
  ['src/data/sounds.ts', 'SOUNDS', SOUNDS], ['src/data/sounds.ts', 'RADIO', RADIO], ['src/data/sounds.ts', 'MASTER', MASTER],
  ['src/data/lines.ts', 'LINES', LINES], ['src/data/ui-text.ts', 'UI', UI], ['src/data/theme.ts', 'THEME', THEME],
]

describe('Lab changes: the real data files', () => {
  it('every setting a lab can send is written out plainly in its data file, so Send to game can find it', () => {
    const lost: string[] = []
    for (const [file, name, obj] of ROOTS) {
      const text = readFileSync(file, 'utf8')
      for (const p of settings(obj, [name])) {
        const value = p.reduce((a: any, k) => a[k], { [name]: obj })
        try {
          const { change } = applyEdit(text, { file, path: p, value })
          // a soldier's kit leaves its defaults to kit(); those get added when first changed
          if (change.was === null && !(name === 'LOOK' && p[1] === 'kits')) lost.push(p.join('.') + ' (not in the file)')
        } catch (e) { lost.push(p.join('.') + ': ' + (e as Error).message) }
      }
    }
    expect(lost).toEqual([])
  })
  it('the gear maker can rewrite any built-in piece, add a new one and take it out again', () => {
    const file = 'src/data/gear.ts', text = readFileSync(file, 'utf8'), bad: string[] = []
    for (const lib of ['GEAR', 'HATS', 'PACKS', 'WORN', 'HULLS', 'TURRETS', 'TANK_KIT']) {
      const all = (GEARS as unknown as Record<string, Record<string, unknown>>)[lib]
      for (const [k, v] of Object.entries(all)) {
        try { if (applyEdit(text, { file, path: [lib, k], value: v }).change.was === null) bad.push(`${lib}.${k} (not in the file)`) } catch (e) { bad.push(`${lib}.${k}: ${(e as Error).message}`) }
      }
    }
    expect(bad).toEqual([])
    const piece = { ...GEARS.GEAR.carbine, name: 'Ray gun', side: [{ s: 'box', p: [0, -1], w: 4, h: 2, c: '#33ccff', name: 'Barrel' }] }
    const out = applyEdit(text, { file, path: ['GEAR', 'custom1'], value: piece }).text
    expect(out).toContain("'Ray gun'")
    expect(applyEdit(out, { file, path: ['GEAR', 'custom1'], value: null }).text).toBe(text)
  })
  it('the map lab can set which specials a map\'s command post offers, and take the list out again', () => {
    const file = 'src/data/maps.ts', text = readFileSync(file, 'utf8')
    for (const m of [0, 1]) {
      const out = applyEdit(text, { file, path: ['MAPS', 'custom', m, 'specials'], value: ['mg', 'tank'] }).text
      expect(out).toContain(`specials: ['mg', 'tank']`)
      expect(applyEdit(out, { file, path: ['MAPS', 'custom', m, 'specials'], value: null }).text).toBe(text)
    }
  })
  it('the title lab can add a chapter film and take it out again, and delete one the game has', () => {
    const file = 'src/data/cinematics.ts', text = readFileSync(file, 'utf8'), first = Object.keys(CINEMATICS)[0]
    const put = (now: Record<string, unknown>, from: Record<string, unknown>, t: string) => smallEdits(file, ['CINEMATICS'], now, from).reduce((a, e) => applyEdit(a, e).text, t)
    const read = (t: string) => { const lit = t.slice(t.indexOf('export const CINEMATICS')); return new Function(`return ${lit.slice(lit.indexOf('= {') + 2, lit.indexOf('\n}\n') + 2)}`)() }
    const more = { ...CINEMATICS, nightRaid: { ...CINEMATICS[first], name: "Night raid (it's dark)" } }
    const added = put(more, CINEMATICS, text)
    expect(read(added)).toEqual(more)
    expect(put(CINEMATICS, more, added)).toBe(text)
    const rest = Object.fromEntries(Object.entries(more).filter(([id]) => id !== first))
    expect(read(put(rest, CINEMATICS, text))).toEqual(rest)
  })
  it('the campaign lab can rewrite the whole campaign: new chapters, missions moved, slots taken out', async () => {
    const file = 'src/data/briefings.ts'
    const now: Campaign[] = JSON.parse(JSON.stringify(CAMPAIGNS))
    const moved = now[0].slots.shift()!
    now.push({ tab: 'Finale', title: "The odd site", line: 'One more push.', slots: [moved, { plan: '' }] })
    now[1].title = "It's \"wet\""
    now.splice(2, 1)
    let text = readFileSync(file, 'utf8')
    for (const e of listEdits(file, 'CAMPAIGNS', now, CAMPAIGNS)) text = applyEdit(text, e).text
    // read the list back out of the rewritten file
    const lit = text.slice(text.indexOf('export const CAMPAIGNS'))
    const body = lit.slice(lit.indexOf('['), lit.indexOf('\n]\n') + 2)
    expect(new Function(`return ${body}`)()).toEqual(now)
    expect((await issueFor('campaign', 'Campaign lab', listEdits(file, 'CAMPAIGNS', now, CAMPAIGNS))).onClipboard).toBe(false)
  })
  it('the campaign lab can also cut the campaign down to fewer chapters', () => {
    const file = 'src/data/briefings.ts'
    const now: Campaign[] = [{ ...CAMPAIGNS[1], slots: [...CAMPAIGNS[1].slots, ...CAMPAIGNS[0].slots] }]
    let text = readFileSync(file, 'utf8')
    for (const e of listEdits(file, 'CAMPAIGNS', now, CAMPAIGNS)) text = applyEdit(text, e).text
    const lit = text.slice(text.indexOf('export const CAMPAIGNS'))
    expect(new Function(`return ${lit.slice(lit.indexOf('['), lit.indexOf('\n]\n') + 2)}`)()).toEqual(now)
  })
  it('every lab with Copy settings also has Send to game', () => {
    const labs = readdirSync('.').filter(d => { try { return readFileSync(join(d, 'index.html'), 'utf8').includes('id="copy"') } catch { return false } })
    expect(labs.length).toBeGreaterThanOrEqual(6)
    for (const d of labs) {
      expect(readFileSync(join(d, 'index.html'), 'utf8'), d).toContain('id="send"')
      const script = /src="\.\.\/src\/([\w-]+)\.ts"/.exec(readFileSync(join(d, 'index.html'), 'utf8'))![1]
      expect(readFileSync(`src/${script}.ts`, 'utf8'), script).toContain('wireSend(')
    }
  })
  it(`the issue link carries the changes (${MAX_URL} characters): readable when they fit, packed when not`, async () => {
    const small: Edit[] = [{ file: 'src/data/hud.ts', path: ['HUD', 'radio', 'fontSize'], value: 12 }]
    const a = await issueFor('hud', 'HUD lab', small)
    expect(a.onClipboard).toBe(false)
    expect(a.title).toBe('Lab settings: HUD lab, 1 change')
    expect(a.block.startsWith('```json')).toBe(true)
    expect(readPatch(decodeURIComponent(a.url.split('&body=')[1]))).toMatchObject({ lab: 'hud', edits: small })
    // a whole new map with all its lines, cover and waves: far too long as JSON, fits packed
    const map = JSON.parse(JSON.stringify(RANGE.frost)); map.id = 'c-new'
    const whole: Edit[] = [{ file: 'src/data/maps.ts', path: ['MAPS', 'custom', 9], value: map }, { file: 'src/data/maps.ts', path: ['MAPS', 'custom', 10], value: { ...map, id: 'c-new2' } }]
    expect(encodeURIComponent(JSON.stringify(whole)).length).toBeGreaterThan(MAX_URL)
    const b = await issueFor('maps', 'Map lab', whole)
    expect(b.onClipboard).toBe(false)
    expect(b.url.length).toBeLessThanOrEqual(MAX_URL)
    expect(b.block.startsWith('```' + PACKED)).toBe(true)
    expect(readPatch(decodeURIComponent(b.url.split('&body=')[1]))).toMatchObject({ lab: 'maps', edits: whole })
  })
  it('only sends too big even packed go by clipboard, and the pasted block reads back, fenced or bare', async () => {
    // random numbers barely pack
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) % 100000
    const huge: Edit[] = [{ file: 'src/data/maps.ts', path: ['MAPS', 'custom', 'obstacles'], value: Array.from({ length: 2000 }, () => ({ x: rnd(), y: rnd() })) }]
    const c = await issueFor('maps', 'Map lab', huge)
    expect(c.onClipboard).toBe(true)
    expect(c.url.length).toBeLessThan(MAX_URL)
    const issue = decodeURIComponent(c.url.split('&body=')[1])
    expect(readPatch(issue + c.block)).toMatchObject({ lab: 'maps', edits: huge })
    const bare = c.block.split('\n').slice(1, -1).join('\n')
    expect(readPatch(issue + bare)).toMatchObject({ lab: 'maps', edits: huge })
    expect(() => readPatch(issue + c.block.slice(0, 400) + '\n```')).toThrow(/damaged/)
  })
  it("pasting a lab's Copy settings text instead says so in a plain sentence (issue #244)", () => {
    const pasted = 'Sent from the **Map lab**. Press **Submit new issue**.\n\nMap lab (changed sections, for src/data/maps.ts):\n{\n  "c-x": {\n    "roster": [\n      {"id":"rifles","start":true}\n    ]\n  }\n}'
    expect(() => readPatch(pasted)).toThrow(/Copy settings text/)
  })
})
