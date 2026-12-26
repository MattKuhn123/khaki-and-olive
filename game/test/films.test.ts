// Which films the Theater lets you watch. Made-up campaigns, never Matt's.
import { describe, expect, it } from 'vitest'
import type { Campaign } from '../src/data/briefings'
import { filmList, keepLoss, lostGrounds } from '../src/sim/films'

const ground: Record<string, string> = { a: 'sand', b: 'snow', c: 'snow', d: 'mud' }
const chapter = (missions: string[], opening?: string): Campaign => ({ tab: '', title: '', line: '', opening, slots: missions.map(mission => ({ mission })) }) as Campaign
const campaigns = [chapter(['a', 'b'], 'one'), chapter(['c'], 'gone'), chapter(['d'], 'three')]
const list = (open: number, lost: string[] = [], won: string[] = [], all = campaigns) => filmList(all, campaigns.map((_, i) => (i < open ? 'open' : 'locked')), ['one', 'three', 'spare'], ['mud', 'moon', 'snow', 'sand'], g => lost.includes(g), id => ground[id], id => won.includes(id))

describe('Films in the Theater', () => {
  it('lists each chapter\'s opening that still exists, open once its chapter is', () => {
    expect(list(1).openings).toEqual([{ id: 'one', chapter: 0, open: true }, { id: 'three', chapter: 2, open: false }])
    expect(list(3).openings.every(f => f.open)).toBe(true)
  })
  it('lists every ground\'s losing film in the order the campaign reaches it, open only once you have lost on it', () => {
    expect(list(1).losses.map(f => [f.id, f.open])).toEqual([['snow', false], ['sand', false], ['mud', false], ['moon', false]])
    expect(list(3).losses.some(f => f.open)).toBe(false)
    expect(list(1, ['mud', 'snow']).losses.filter(f => f.open).map(f => f.id)).toEqual(['snow', 'mud'])
  })
  it('offers the film that ends the campaign once its last battle is won, and none where no battle is marked as the last', () => {
    const ending = campaigns.map((c, i) => (i === 2 ? { ...c, slots: [{ mission: 'd', where: '', finale: true as const }] } : c))
    expect(list(3).victory).toBeNull()
    expect(list(3, [], ['a', 'b', 'c'], ending).victory).toEqual({ open: false })
    expect(list(3, [], ['d'], ending).victory).toEqual({ open: true })
  })
  it('remembers each ground lost on once, and survives a broken save', () => {
    const m = new Map<string, string>(), store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
    expect(lostGrounds(store)).toEqual([])
    keepLoss('mud', store); keepLoss('snow', store); keepLoss('mud', store)
    expect(lostGrounds(store)).toEqual(['mud', 'snow'])
    for (const k of m.keys()) m.set(k, '{nope')
    expect(lostGrounds(store)).toEqual([])
  })
})
