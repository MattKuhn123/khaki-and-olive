// Campaign progress: operations open one at a time, and clearing a biome opens the next.
import { describe, expect, it } from 'vitest'
import { CAMPAIGNS, type Campaign } from '../src/data/briefings'
import { allMissions } from '../src/missions'
import { campaignState, isWon, newlyOpened } from '../src/sim/campaign'

// a made-up campaign list: two biomes of three, one slot still in planning
const C: Campaign[] = [
  { biome: 'desert', tab: 'Desert', title: '', line: '', slots: [{ mission: 'd1', where: '' }, { mission: 'd2', where: '' }, { plan: 'later' }] },
  { biome: 'swamp', tab: 'Swamp', title: '', line: '', slots: [{ mission: 's1', where: '' }, { mission: 's2', where: '' }, { mission: 's3', where: '' }] },
  { biome: 'alpine', tab: 'Alpine', title: '', line: '', slots: [{ mission: 'a1', where: '' }, { plan: 'later' }, { plan: 'later' }] },
]
const built = new Set(['d1', 'd2', 's1', 's2', 's3', 'a1'])
const st = (wins: string[], playtest = false) => campaignState(C, built, id => wins.includes(id), playtest)

describe('Campaign: unlocking operations in order', () => {
  it('a fresh start opens only the first campaign, and only its first operation', () => {
    const s = st([])
    expect(s.biomes).toEqual(['open', 'locked', 'locked'])
    expect(s.missions).toEqual({ d1: 'open', d2: 'locked', s1: 'locked', s2: 'locked', s3: 'locked', a1: 'locked' })
  })
  it('winning an operation opens the next one in its campaign; won ones stay open to replay', () => {
    const s = st(['d1'])
    expect(s.missions.d1).toBe('open'); expect(s.missions.d2).toBe('open'); expect(s.biomes[1]).toBe('locked')
  })
  it('winning every built operation in a campaign opens the next campaign and its first operation', () => {
    const s = st(['d1', 'd2'])
    expect(s.cleared[0]).toBe(true)
    expect(s.biomes).toEqual(['open', 'open', 'locked'])
    expect(s.missions.s1).toBe('open'); expect(s.missions.s2).toBe('locked')
  })
  it('slots still in planning never block: two built desert operations are the whole desert for now', () => {
    expect(st(['d1', 'd2']).biomes[1]).toBe('open')
  })
  it('campaigns go strictly in order: wins further on do not open anything while an earlier campaign is unfinished', () => {
    const s = st(['s1', 's2', 's3'])
    expect(s.biomes).toEqual(['open', 'locked', 'locked'])
    expect(s.missions.a1).toBe('locked')
  })
  it('a win reports what it just opened, so the report can say so', () => {
    expect(newlyOpened(st(['d1']), st(['d1', 'd2']))).toEqual(['s1'])
    expect(newlyOpened(st([]), st(['d1']))).toEqual(['d2'])
  })
  it('playtest mode (/play/?playtest) opens every operation and every campaign, without touching progress', () => {
    const s = st([], true)
    expect(s.biomes.every(b => b === 'open')).toBe(true)
    expect(Object.values(s.missions).every(m => m === 'open')).toBe(true)
    expect(s.cleared).toEqual([false, false, false])
  })
  it('a win is on file once the mission saved a win (or, from older saves, any Speed medal, which only a win earns)', () => {
    expect(isWon({ won: true })).toBe(true)
    expect(isWon({ speed: 1 })).toBe(true)
    expect(isWon({ carnage: 3 })).toBe(false)
    expect(isWon({})).toBe(false)
  })
  it('the real campaigns: a fresh start can play only the first desert operation', () => {
    const ids = new Set(allMissions().map(m => m.id))
    const s = campaignState(CAMPAIGNS, ids, () => false)
    const open = Object.entries(s.missions).filter(([, v]) => v === 'open').map(([k]) => k)
    const first = CAMPAIGNS[0].slots.find(x => 'mission' in x && ids.has(x.mission))
    expect(open).toEqual([first && 'mission' in first ? first.mission : ''])
  })
})
