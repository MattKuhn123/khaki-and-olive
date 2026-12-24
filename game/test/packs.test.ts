// Packs (packs.ts): one engine, a version of the game per pack, each with its own look, campaign,
// story and missions. These check the plumbing: building, saves, Send to game, New pack.
import { cpSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { gameNames, packData, packFile, packList, packOut } from '../packs'
import { readPatch } from '../scripts/lab-patch'
import { copyToPack, makePack, NEW_CAMPAIGN, packCopyText } from '../scripts/pack-files'
import { gameList, packKey } from '../src/ui/pack'
import { issueFor, packEdit } from '../src/ui/lab-send'
import { overlay } from '../src/data/overlay'
import { LINES_CHANGES, UI_CHANGES } from '../src/data/pack-words'
import { MAPS as COBALT_MAPS } from '../src/packs/cobalt/maps'
import { STINGS as COBALT_STINGS, THEMES as COBALT_SONGS } from '../src/packs/cobalt/songs'
import { TITLE as COBALT_TITLE } from '../src/packs/cobalt/title'
import { ENDING as COBALT_ENDING } from '../src/packs/cobalt/ending'
import { STINGS, THEMES } from '../src/data/songs'
import { TITLE } from '../src/data/title'
import { labNavHtml, packPath } from '../src/ui/lab-nav'

const fresh = () => {
  const root = mkdtempSync(join(tmpdir(), 'pack-'))
  mkdirSync(join(root, 'src'), { recursive: true }); cpSync('src/data', join(root, 'src', 'data'), { recursive: true })
  return root
}

describe('Packs', () => {
  it('every page builds into the pack\'s own folder', () => {
    expect(packOut('../play', 'scifi')).toBe('../scifi/play')
    expect(packOut('../../units', 'scifi')).toBe('../../scifi/units')
    expect(packOut('../../units', '')).toBe('../../units')
  })
  it('every version of the game lists them all, by the name on their title screens', async () => {
    const { define } = await (gameNames().config as () => Promise<{ define: Record<string, string> }>)()
    const games = JSON.parse(define.__GAMES__)
    expect(games.map((g: { pack: string }) => g.pack)).toEqual(['', ...packList()])
    expect(games.every((g: { name: string }) => g.name)).toBe(true)
    const three = [{ pack: '', name: 'A' }, { pack: 'scifi', name: 'B' }, { pack: 'castle', name: 'C' }]
    expect(gameList(three, '').map(g => [g.href, g.here])).toEqual([['../play/', true], ['../scifi/play/', false], ['../castle/play/', false]])
    expect(gameList(three, 'scifi').map(g => [g.href, g.here])).toEqual([['../../play/', false], ['../../scifi/play/', true], ['../../castle/play/', false]])
  })
  it('every page loads ui/pack first, so a pack\'s saves never mix with another\'s', () => {
    const entries = ['src/main.ts', ...['campaign', 'charity', 'hud', 'intel', 'maps', 'menus', 'music', 'powers', 'radio', 'sfx', 'terrain', 'theme', 'title', 'units'].map(l => `src/${l}-lab.ts`)]
    for (const f of entries) expect(readFileSync(f, 'utf8').split('\n').find(l => l.startsWith('import')), f).toMatch(/^import '\.\/ui\/pack'/)
  })
  it('a pack keeps its saves under its own name; the army men game keeps today\'s keys', () => {
    expect(packKey('kao2-best-c-wellhead', 'scifi')).toBe('kao@scifi:kao2-best-c-wellhead')
    expect(packKey('kao2-best-c-wellhead', '')).toBe('kao2-best-c-wellhead')
    expect(packKey('other', 'scifi')).toBe('other')
  })
  it('a pack\'s copy of a data file still finds the game\'s code from the pack folder', () => {
    expect(packCopyText(`import type { Pt } from '../sim/geom'\nimport { STATS } from './stats'\nx as import('../ui/map-tags').T`))
      .toBe(`import type { Pt } from '../../sim/geom'\nimport { STATS } from '../../data/stats'\nx as import('../../ui/map-tags').T`)
  })
  it('Send to game in a pack writes into the pack\'s files and counts per pack', async () => {
    const it1 = await issueFor('maps', 'Map lab', [{ file: 'src/data/maps.ts', path: ['MAPS', 'custom', 0, 'name'], value: 'Gate' }], 'scifi')
    expect(it1.title).toContain('scifi pack')
    const p = readPatch(decodeURIComponent(it1.url.split('&body=')[1]))
    expect(p.lab).toBe('maps@scifi')
    expect(p.edits[0].file).toBe('src/packs/scifi/maps.ts')
  })
  it('a pack\'s first change to a file starts from the army men copy', () => {
    const root = fresh()
    expect(copyToPack('src/packs/scifi/stats.ts', root)).toBe(true)
    expect(copyToPack('src/packs/scifi/stats.ts', root)).toBe(false)
    expect(readFileSync(join(root, 'src/packs/scifi/stats.ts'), 'utf8')).toContain('export const STATS')
  })
  it('New pack: the starting look, its own campaign and only the practice map', () => {
    const root = fresh()
    makePack('scifi', 'console', root)
    const dir = join(root, 'src/packs/scifi')
    expect(readFileSync(join(dir, 'theme.ts'), 'utf8')).toMatch(/panel: 'console'/)
    const camp = readFileSync(join(dir, 'briefings.ts'), 'utf8')
    expect(camp).toContain(NEW_CAMPAIGN[0].title)
    expect(camp).not.toContain("mission: 'c-wellhead'")
    const maps = readFileSync(join(dir, 'maps.ts'), 'utf8').split('export const MAPS')[1]
    expect(maps).toContain("id: 'sandbox'")
    expect(maps).not.toContain("id: 'c-wellhead'")
    expect(() => makePack('scifi', 'console', root)).toThrow(/already/)
    expect(() => makePack('Sci Fi', 'console', root)).toThrow(/lower-case/)
  })
  it('wording in a pack: only the changed lines go in its pack-words.ts; every other line stays the army men game\'s', () => {
    expect(packEdit({ file: 'src/data/lines.ts', path: ['LINES', 'sector', 'contact'], value: 'Bogeys, {s}!' }, 'scifi'))
      .toEqual({ file: 'src/packs/scifi/pack-words.ts', path: ['LINES_CHANGES', 'sector', 'contact'], value: 'Bogeys, {s}!' })
    expect(packEdit({ file: 'src/data/ui-text.ts', path: ['UI', 'ops', 'soon'], value: 'later' }, 'scifi').file).toBe('src/packs/scifi/pack-words.ts')
    expect(packEdit({ file: 'src/data/stats.ts', path: ['STATS', 'units'], value: 1 }, 'scifi').file).toBe('src/packs/scifi/stats.ts')
    const base = { sector: { contact: 'Contact, {s}!', pinned: 'Pinned in {s}!' }, n: 3 }
    overlay(base, { sector: { contact: 'Bogeys, {s}!', gone: 'x' }, n: 'no' })
    expect(base).toEqual({ sector: { contact: 'Bogeys, {s}!', pinned: 'Pinned in {s}!' }, n: 3 }) // unknown lines and wrong types are left out
    // the army men game changes nothing
    expect(LINES_CHANGES).toEqual({}); expect(UI_CHANGES).toEqual({})
  })
  it('the lab bar picks a pack and keeps you on the same lab', () => {
    expect(labNavHtml('maps', '../', '', ['scifi'])).toContain('<option value="scifi">scifi</option>')
    expect(packPath('maps', 'scifi', '../', '')).toBe('../scifi/maps/')
    expect(packPath('maps', '', '../', 'scifi')).toBe('../../maps/')
    expect(packPath('play', 'medieval', '../', 'scifi')).toBe('../../medieval/play/')
  })
})

describe('A pack file that builds on the army men game\'s own', () => {
  it('reads the army men file, while every other file reads the pack\'s copy', async () => {
    const army = packFile('ending.ts', ''), own = packFile('ending.ts', 'cobalt'), main = army.replace('data/ending.ts', 'main.ts')
    const from = (importer: string) => (packData('cobalt').resolveId as Function).call({ resolve: async () => ({ id: army }) }, './ending', importer, {})
    expect(own).not.toBe(army)
    expect(await from(own)).toBe(null) // null = leave it as it is
    expect(await from(main)).toBe(own)
  })
})

describe('A pack\'s soundtrack', () => {
  it('every Cobalt & Crimson mission and its title screen name a song the pack has', () => {
    for (const m of COBALT_MAPS.custom) expect(COBALT_SONGS[m.music!], m.id).toBeTruthy()
    expect(COBALT_SONGS[COBALT_TITLE.music.theme]).toBeTruthy()
    expect(COBALT_SONGS[COBALT_ENDING.music.theme]).toBeTruthy()
  })
  it('Cobalt & Crimson opens and closes on its own music, not the army men game\'s', () => {
    expect(COBALT_SONGS[COBALT_TITLE.music.theme].hash).not.toBe(THEMES[TITLE.music.theme].hash)
    for (const k of ['victory', 'defeat'] as const) expect(COBALT_STINGS[k].hash).not.toBe(STINGS[k].hash)
  })
})

describe('A pack as an installed app', () => {
  const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url))
  it('Cobalt & Crimson has its own icon, id and saved copy, apart from the army men game\'s', () => {
    const [army, cobalt] = ['play', 'cobalt/play'].map(d => JSON.parse(read(`${d}/manifest.webmanifest`).toString()))
    expect(cobalt.id).not.toBe(army.id); expect(cobalt.name).not.toBe(army.name)
    for (const f of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
      expect(read(`cobalt/play/${f}`).equals(read(`play/${f}`)), f).toBe(false)
      expect(read(`cobalt/play/${f}`).equals(read(`game/src/packs/cobalt/icons/${f}`)), f).toBe(true)
    }
    expect(read('cobalt/play/sw.js').toString()).not.toContain('kao-play-')
  })
})
