// What a lab keeps and sends while the game moves on underneath it. Checked on made-up maps, never the game's own.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { gitBlob } from '../packs'
import { applyEdits, code, readPatch } from '../scripts/lab-patch'
import type { CustomMap } from '../src/data/maps'
import { labDraft, labMaps, print, sameData } from '../src/data/maplab-save'
import { smallEdits } from '../src/ui/lab-send'

const map = (id: string, more = {}) => ({ id, name: id, briefing: { intro: '', tip: '' }, ...more }) as unknown as CustomMap
const ids = (l: CustomMap[] | null) => l?.map(m => m.id)

describe('Map lab drafts: only the missions you touched are kept', () => {
  const game = [map('a'), map('b'), map('c')]
  it('a touched mission stands in for the game\'s; a mission added to the game later is there too', () => {
    const list = labMaps({ maps: { b: map('b', { name: 'mine' }) } }, game)
    expect(ids(list)).toEqual(['a', 'b', 'c'])
    expect(list![1].name).toBe('mine')
  })
  it('a mission made in the lab goes at the end; one deleted in the lab stays out; nothing touched is just the game', () => {
    expect(ids(labMaps({ maps: { n: map('n') }, gone: ['a'] }, game))).toEqual(['b', 'c', 'n'])
    expect(labMaps({ maps: {}, gone: [] }, game)).toBe(null)
    expect(labMaps(null, game)).toBe(null)
  })
  it('an old draft (the whole list) never takes out a mission added to the game since, and keeps your changes', () => {
    const old = { custom: [map('a'), map('b', { name: 'mine' })] }
    expect(ids(labMaps(old, game))).toEqual(['a', 'b', 'c'])
    expect(Object.keys(labDraft(old, game).maps)).toEqual(['b'])
  })
  it('the same settings written in another order count as the same', () => {
    expect(sameData({ x: 1, y: [2] }, { y: [2], x: 1, z: undefined })).toBe(true)
    expect(print({ x: 1, y: 2 })).toBe(print({ y: 2, x: 1 }))
    expect(print({ x: 1 })).not.toBe(print({ x: 2 }))
  })
})

describe('Send to game: the lab may have been open since before the game changed', () => {
  const rocks = (...xs: number[]) => xs.map(x => ({ x, r: 20 }))
  const file = (v: unknown) => `// rocks\nexport const M = {\n  rocks: ${code(v, '  ', 20)},\n  other: 1,\n}\n`
  const start = rocks(1, 2, 3, 4, 5, 6)
  const edits = (now: unknown) => smallEdits('src/data/maps.ts', ['M', 'rocks'], now, start)
  it('sending twice from one open tab takes a rock out once, not one more each time', () => {
    const first = applyEdits(file(start), edits(rocks(1, 3, 4, 5, 6)), file(start)).text
    expect(first).toBe(file(rocks(1, 3, 4, 5, 6)))
    expect(applyEdits(first, edits(rocks(1, 3, 4, 5, 6)), file(start)).text).toBe(first)
    expect(applyEdits(first, edits(rocks(1, 3, 4, 5, 6, 7)), file(start)).text).toBe(file(rocks(1, 3, 4, 5, 6, 7)))
  })
  it('a change made to the game elsewhere in the file since is kept', () => {
    const today = file(start).replace('other: 1', 'other: 2')
    expect(applyEdits(today, edits(rocks(1, 3, 4, 5, 6)), file(start)).text).toBe(file(rocks(1, 3, 4, 5, 6)).replace('other: 1', 'other: 2'))
  })
  it('a page names its data files the way git does, and a send may only name file versions', () => {
    const f = 'src/data/pages.ts'
    expect(gitBlob(readFileSync(f))).toBe(execFileSync('git', ['hash-object', '--no-filters', f], { encoding: 'utf8' }).trim())
    const body = (v: string) => '```json\n' + JSON.stringify({ lab: 'maps', from: { 'src/data/maps.ts': v }, edits: [] }) + '\n```'
    expect(() => readPatch(body('0123456789abcdef'))).not.toThrow()
    expect(() => readPatch(body('--output=x'))).toThrow()
  })
})
