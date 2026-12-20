// Packs (packs.ts): one engine, a version of the game per pack, each with its own look, campaign,
// story and missions. These check the plumbing: building, saves, Send to game, New pack.
import { cpSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { packOut } from '../packs'
import { readPatch } from '../scripts/lab-patch'
import { copyToPack, makePack, NEW_CAMPAIGN, packCopyText } from '../scripts/pack-files'
import { packKey } from '../src/ui/pack'
import { issueFor } from '../src/ui/lab-send'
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
  it('the lab bar picks a pack and keeps you on the same lab', () => {
    expect(labNavHtml('maps', '../', '', ['scifi'])).toContain('<option value="scifi">scifi</option>')
    expect(packPath('maps', 'scifi', '../', '')).toBe('../scifi/maps/')
    expect(packPath('maps', '', '../', 'scifi')).toBe('../../maps/')
    expect(packPath('play', 'medieval', '../', 'scifi')).toBe('../../medieval/play/')
  })
})
