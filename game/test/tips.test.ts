// First-time tips own the radio's place while they are up, so battle chatter can't crowd them out.
import { describe, expect, it } from 'vitest'
import { RED_SECS, TIP_GAP, TIP_SECS, Tips } from '../src/ui/tips'

const make = () => { const seen: Record<string, number> = {}; return { seen, tips: new Tips(() => seen, id => { seen[id] = 1 }) } }
const run = (t: Tips, secs: number, covered = false, phone = true) => { for (let i = 0; i < Math.round(secs * 4); i++) t.tick(0.25, covered, phone) }
const chat = { from: 'Rifles 1', text: 'Contact!', tier: 'chat' as const }, news = { from: 'HQ', text: 'News', tier: 'news' as const }, red = { from: 'HQ', text: 'Armor!', tier: 'act' as const, key: 'armor' }

describe('First-time tips', () => {
  it('chatter is dropped while a tip is up, and HQ news waits until it is over', () => {
    const { tips } = make(); expect(tips.holds(chat)).toBe(false)
    tips.add('jobs'); tips.tick(0, false, true)
    expect(tips.holds(chat)).toBe(true); expect(tips.holds(news)).toBe(true); expect(tips.release()).toEqual([])
    tips.done('jobs'); expect(tips.release()).toEqual([news]); expect(tips.release()).toEqual([])
  })
  it('a squad answering your order is never held', () => {
    const { tips } = make(); tips.add('jobs'); tips.tick(0, false, true)
    expect(tips.holds({ ...chat, cmd: true })).toBe(false)
  })
  it(`a red line takes the phone's strip for ${RED_SECS} s, then the tip comes back with the time it had left`, () => {
    const { tips } = make(); tips.add('jobs'); run(tips, 2)
    expect(tips.holds(red)).toBe(false); expect(tips.up(false, true)).toBe(false); expect(tips.up(false, false)).toBe(true)
    run(tips, RED_SECS); expect(tips.up(false, true)).toBe(true)
    expect(tips.now!.left).toBeGreaterThanOrEqual(TIP_SECS.jobs - 2 - 0.25)
    run(tips, TIP_SECS.jobs); expect(tips.now).toBeNull()
  })
  it('doing the thing ends the tip for good', () => {
    const { tips, seen } = make(); tips.add('order'); run(tips, 1); tips.done('order')
    expect(tips.now).toBeNull(); expect(seen.order).toBe(1); tips.add('order'); expect(tips.queue).toEqual([])
  })
  it('a tip cut off before anyone could read it shows again next battle', () => {
    const { tips } = make(); tips.add('jobs'); run(tips, 1); tips.clear(); tips.add('jobs'); expect(tips.queue).toEqual(['jobs'])
  })
  it(`tips about things that turn up in battle keep ${TIP_GAP} s apart`, () => {
    const { tips } = make(); tips.add('jobs'); run(tips, 1); tips.add('power'); tips.done('jobs')
    run(tips, TIP_GAP - 1); expect(tips.now).toBeNull(); run(tips, 2); expect(tips.now?.id).toBe('power')
  })
  it('a tip about a crate or a support request goes when the crate or the request does', () => {
    const { tips } = make(); tips.when('crate', true); run(tips, 1); expect(tips.now?.id).toBe('crate')
    tips.when('crate', false); expect(tips.now).toBeNull()
    tips.when('request', true); tips.when('request', false); run(tips, TIP_GAP + 1); expect(tips.now).toBeNull()
  })
})
