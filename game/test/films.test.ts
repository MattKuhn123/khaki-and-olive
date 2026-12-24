// Which films the Theater lets you watch. Made-up campaigns, never Matt's.
import { describe, expect, it } from 'vitest'
import type { Campaign } from '../src/data/briefings'
import { filmList } from '../src/sim/films'

const ground: Record<string, string> = { a: 'sand', b: 'snow', c: 'snow', d: 'mud' }
const chapter = (missions: string[], opening?: string): Campaign => ({ tab: '', title: '', line: '', opening, slots: missions.map(mission => ({ mission })) }) as Campaign
const campaigns = [chapter(['a', 'b'], 'one'), chapter(['c'], 'gone'), chapter(['d'], 'three')]
const list = (open: number) => filmList(campaigns, campaigns.map((_, i) => (i < open ? 'open' : 'locked')), ['one', 'three', 'spare'], ['mud', 'moon', 'snow', 'sand'], id => ground[id])

describe('Films in the Theater', () => {
  it('lists each chapter\'s opening that still exists, open once its chapter is', () => {
    expect(list(1).openings).toEqual([{ id: 'one', chapter: 0, open: true }, { id: 'three', chapter: 2, open: false }])
    expect(list(3).openings.every(f => f.open)).toBe(true)
  })
  it('lists every ground\'s losing film in the order the campaign reaches it, open with the first chapter on that ground', () => {
    expect(list(1).losses.map(f => [f.id, f.open])).toEqual([['snow', true], ['sand', true], ['mud', false], ['moon', true]])
    expect(list(3).losses.every(f => f.open)).toBe(true)
  })
})
