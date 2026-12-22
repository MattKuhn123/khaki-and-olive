// Campaign progress: operations open one at a time, and clearing a chapter opens the next.
// Matt sets the chapters and their order in the campaign lab (/campaign/).
import { describe, expect, it } from 'vitest'
import { CAMPAIGNS, type Campaign } from '../src/data/briefings'
import { allMissions } from '../src/missions'
import { campaignState, isWon, newlyOpened, skirmishUnlocks, defaultUnlocks, chapterUnlocks } from '../src/sim/campaign'

// a made-up campaign list: three chapters, some slots still in planning
const C: Campaign[] = [
  { tab: 'Desert', title: '', line: '', slots: [{ mission: 'd1', where: '' }, { mission: 'd2', where: '' }, { plan: 'later' }] },
  { tab: 'Swamp', title: '', line: '', slots: [{ mission: 's1', where: '' }, { mission: 's2', where: '' }, { mission: 's3', where: '' }] },
  { tab: 'Alpine', title: '', line: '', slots: [{ mission: 'a1', where: '' }, { plan: 'later' }, { plan: 'later' }] },
]
const built = new Set(['d1', 'd2', 's1', 's2', 's3', 'a1'])
const st = (wins: string[], playtest = false) => campaignState(C, built, id => wins.includes(id), playtest)

describe('Campaign: unlocking operations in order', () => {
  it('a fresh start opens only the first campaign, and only its first operation', () => {
    const s = st([])
    expect(s.chapters).toEqual(['open', 'locked', 'locked'])
    expect(s.missions).toEqual({ d1: 'open', d2: 'locked', s1: 'locked', s2: 'locked', s3: 'locked', a1: 'locked' })
  })
  it('winning an operation opens the next one in its campaign; won ones stay open to replay', () => {
    const s = st(['d1'])
    expect(s.missions.d1).toBe('open'); expect(s.missions.d2).toBe('open'); expect(s.chapters[1]).toBe('locked')
  })
  it('an operation put in front of ones already won opens to be played, and the won ones stay open', () => {
    const s = st(['d2'])
    expect(s.missions.d1).toBe('open'); expect(s.missions.d2).toBe('open'); expect(s.chapters[1]).toBe('locked')
  })
  it('winning every built operation in a campaign opens the next campaign and its first operation', () => {
    const s = st(['d1', 'd2'])
    expect(s.cleared[0]).toBe(true)
    expect(s.chapters).toEqual(['open', 'open', 'locked'])
    expect(s.missions.s1).toBe('open'); expect(s.missions.s2).toBe('locked')
  })
  it('slots still in planning never block: two built desert operations are the whole desert for now', () => {
    expect(st(['d1', 'd2']).chapters[1]).toBe('open')
  })
  it('campaigns go strictly in order: wins further on do not open anything while an earlier campaign is unfinished', () => {
    const s = st(['s1', 's2', 's3'])
    expect(s.chapters).toEqual(['open', 'locked', 'locked'])
    expect(s.missions.a1).toBe('locked')
  })
  it('a win reports what it just opened, so the report can say so', () => {
    expect(newlyOpened(st(['d1']), st(['d1', 'd2']))).toEqual(['s1'])
    expect(newlyOpened(st([]), st(['d1']))).toEqual(['d2'])
  })
  it('playtest mode (/play/?playtest) opens every operation and every campaign, without touching progress', () => {
    const s = st([], true)
    expect(s.chapters.every(b => b === 'open')).toBe(true)
    expect(Object.values(s.missions).every(m => m === 'open')).toBe(true)
    expect(s.cleared).toEqual([false, false, false])
  })
  it('a win is on file once the mission saved a win (or, from older saves, any Speed medal, which only a win earns)', () => {
    expect(isWon({ won: true })).toBe(true)
    expect(isWon({ speed: 1 })).toBe(true)
    expect(isWon({ carnage: 3 })).toBe(false)
    expect(isWon({})).toBe(false)
  })
  it('chapters can hold any number of operations, from any biome, and an empty chapter never blocks', () => {
    const free: Campaign[] = [
      { tab: 'One', title: '', line: '', slots: [{ mission: 'd1', where: '' }, { mission: 's1', where: '' }, { mission: 'a1', where: '' }, { mission: 'd2', where: '' }] },
      { tab: 'Empty', title: '', line: '', slots: [] },
      { tab: 'Two', title: '', line: '', slots: [{ mission: 's2', where: '' }] },
    ]
    const s = campaignState(free, built, id => ['d1', 's1', 'a1', 'd2'].includes(id))
    expect(s.chapters).toEqual(['open', 'open', 'open'])
    expect(s.missions.s2).toBe('open')
  })
  it('the real campaign: every mission it names sits in one slot only', () => {
    const ids = CAMPAIGNS.flatMap(c => c.slots.flatMap(x => 'mission' in x ? [x.mission] : []))
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('the real campaigns: a fresh start can play only the first desert operation', () => {
    const ids = new Set(allMissions().map(m => m.id))
    const s = campaignState(CAMPAIGNS, ids, () => false)
    const open = Object.entries(s.missions).filter(([, v]) => v === 'open').map(([k]) => k)
    const first = CAMPAIGNS[0].slots.find(x => 'mission' in x && ids.has(x.mission))
    expect(open).toEqual([first && 'mission' in first ? first.mission : ''])
  })
})

describe('Skirmish: campaign wins unlock Olive forces and goals', () => {
  const un = (done: number, n = 4) => skirmishUnlocks(Array.from({ length: n }, (_, i) => i < done), defaultUnlocks(n))
  it('the even spread: every chapter unlocks something, Heavy is the last chapter\'s reward', () => {
    expect(defaultUnlocks(4)).toEqual([['easy', 'hold'], ['medium', 'destroy'], ['escort', 'survive'], ['hard']])
    expect(defaultUnlocks(1)[0].length).toBe(7)
    expect(defaultUnlocks(0)).toEqual([])
  })
  it('a fresh start has nothing unlocked; each locked word names the chapter to clear', () => {
    const u = un(0)
    expect(u.tiers).toEqual([]); expect(u.goals).toEqual([])
    expect(u.clear).toEqual({ easy: 1, hold: 1, medium: 2, destroy: 2, escort: 3, survive: 3, hard: 4 })
  })
  it('clearing chapters opens their words', () => {
    expect(un(1)).toMatchObject({ tiers: ['easy'], goals: ['hold'] })
    expect(un(2)).toMatchObject({ tiers: ['easy', 'medium'], goals: ['hold', 'destroy'] })
    expect(un(4)).toMatchObject({ tiers: ['easy', 'medium', 'hard'], clear: {} })
  })
  it('the campaign lab can set what a chapter unlocks, and a word no chapter lists is open from the start', () => {
    const lab = [{ unlocks: ['hard'] }, { unlocks: ['hold'] }, {}]
    const u = chapterUnlocks(lab)
    expect(u).toEqual([['hard'], ['hold'], []])
    const s = skirmishUnlocks([false, true, false], u)
    expect(s.tiers).toEqual(['easy', 'medium']); expect(s.goals).toEqual(['hold', 'destroy', 'escort', 'survive']); expect(s.clear).toEqual({ hard: 1 })
  })
  it('with no lab setting the spread is used, and playtest opens everything', () => {
    expect(chapterUnlocks([{}, {}, {}, {}])).toEqual(defaultUnlocks(4))
    expect(skirmishUnlocks([false, false], defaultUnlocks(2), true).tiers).toEqual(['easy', 'medium', 'hard'])
  })
})
