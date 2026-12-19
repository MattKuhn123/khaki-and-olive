// Cheat codes: words typed into the Codes box in Settings. Some help, some hurt, some are just chaos (data/cheats.ts).
// Any code on = nothing is saved for that battle. Codes change the battle, so a saved game keeps when they were switched.
import { describe, expect, it } from 'vitest'
import { CHEAT, CHEAT_IDS, CHEAT_KIND, DICE_POOL, discoverCheat, FINDABLE, parseCheat, type CheatId } from '../src/data/cheats'
import { LINES } from '../src/data/lines'
import { orders } from '../src/sim/replay'
import { arena, place, run } from './helpers'

const man = (side: 'khaki' | 'olive' = 'khaki', cheats: CheatId[] = [], x = 300, y = 300) => {
  const sim = arena(); sim.setCheats(cheats)
  const sq = place(sim, side, ['rifle'], x, y)
  return { sim, sq, u: sq.members[0] }
}
const walked = (side: 'khaki' | 'olive', cheats: CheatId[]) => {
  const { sim, sq, u } = man(side, cheats)
  sim.spotOrder(sq, 300, 20, 60); run(sim, 4)
  return Math.hypot(u.x - 300, u.y - 300)
}

describe('Cheat codes: typing and listing', () => {
  it('a typed word means a code, whatever the case or spacing', () => {
    expect(parseCheat('ironmen')).toBe('IRONMEN'); expect(parseCheat(' Iron Men! ')).toBe('IRONMEN'); expect(parseCheat('m80s')).toBe('M80S'); expect(parseCheat('nonsense')).toBeNull()
  })
  it('there are fourteen codes, helpful, harmful and chaotic, and every one has a kind', () => {
    expect(CHEAT_IDS.length).toBe(14)
    expect(new Set(Object.values(CHEAT_KIND))).toEqual(new Set(['helpful', 'harmful', 'chaotic']))
  })
  it('the dice never roll themselves or BRASS (a menu code has nothing to roll)', () => {
    expect(DICE_POOL).not.toContain('DICEROLL'); expect(DICE_POOL).not.toContain('BRASS'); expect(DICE_POOL.length).toBe(12)
  })
  it('BRASS changes nothing in a battle; it opens the menus (any code still marks the battle as cheated)', () => {
    const { sim } = man('khaki', ['BRASS'])
    expect(sim.cheated).toBe(true); expect(arena().cheated).toBe(false)
    expect(walked('khaki', ['BRASS'])).toBeCloseTo(walked('khaki', []), 5)
  })
})

describe('Cheat codes: helpful', () => {
  it('IRONMEN: your men cannot die, olive men still can', () => {
    const a = man('khaki', ['IRONMEN']); a.sim.damage(a.u, 9999, 'melt', null); expect(a.u.alive).toBe(true)
    const b = man('olive', ['IRONMEN']); b.sim.damage(b.u, 9999, 'melt', null); expect(b.u.alive).toBe(false)
  })
  it('DOUBLETIME: your men walk twice as fast', () => {
    expect(walked('khaki', ['DOUBLETIME']) / walked('khaki', [])).toBeCloseTo(CHEAT.doubleTime, 1)
  })
  it('DEEPPOCKETS: reserves never run out', () => {
    const sim = arena({ reserves: 0 }); sim.setCheats(['DEEPPOCKETS']); sim.tick(); expect(sim.reserves).toBeGreaterThan(900)
  })
})

describe('Cheat codes: harmful', () => {
  it('GLASSJAW: one hit kills any of your men', () => {
    const a = man('khaki', ['GLASSJAW']); a.sim.damage(a.u, 1, 'melt', null); expect(a.u.alive).toBe(false)
    const b = man('olive', ['GLASSJAW']); b.sim.damage(b.u, 1, 'melt', null); expect(b.u.alive).toBe(true)
  })
  it('MOLASSES: your men walk at half speed', () => {
    expect(walked('khaki', ['MOLASSES']) / walked('khaki', [])).toBeCloseTo(CHEAT.molasses, 1)
  })
  it('HORNETS: olive walks and fires twice as fast, your men are as before', () => {
    expect(walked('olive', ['HORNETS']) / walked('olive', [])).toBeCloseTo(CHEAT.hornets, 1)
    expect(walked('khaki', ['HORNETS'])).toBeCloseTo(walked('khaki', []), 5)
    const a = man('olive', ['HORNETS']), b = man('olive'); a.u.cool = b.u.cool = 5
    run(a.sim, 1); run(b.sim, 1)
    expect(5 - a.u.cool).toBeCloseTo((5 - b.u.cool) * CHEAT.hornets, 1)
  })
  it('BLINDFOLD: your men see a fraction as far, olive sees as before', () => {
    const a = man('khaki'), b = man('khaki', ['BLINDFOLD']), c = man('olive', ['BLINDFOLD'])
    expect(b.sim.sightOf(b.u) / a.sim.sightOf(a.u)).toBeCloseTo(CHEAT.blindfold, 5)
    expect(c.sim.sightOf(c.u)).toBe(a.sim.sightOf(a.u))
  })
})

describe('Cheat codes: chaotic', () => {
  it('GIANTS: everyone is bigger as a target, and strides longer', () => {
    const a = man(), b = man('khaki', ['GIANTS'])
    expect(b.sim.scaleOf(b.u)).toBe(CHEAT.giants); expect(a.sim.scaleOf(a.u)).toBe(1)
    expect(walked('khaki', ['GIANTS']) / walked('khaki', [])).toBeCloseTo(CHEAT.giants, 1)
  })
  it('TINYTOTS: everyone is smaller as a target, and slower', () => {
    const b = man('olive', ['TINYTOTS']); expect(b.sim.scaleOf(b.u)).toBe(CHEAT.tinyTots)
    expect(walked('khaki', ['TINYTOTS']) / walked('khaki', [])).toBeCloseTo(CHEAT.tinyTots, 1)
  })
  const blastAt = (cheats: CheatId[]) => {
    const { sim, u } = man('khaki', cheats, 300, 300); sim.explode(330, 300, 60, 40, null, 0.5, 'khaki'); return u.maxHp - u.hp
  }
  it('CROSSFIRE: your own blasts hurt your own men (and olive\'s hurt olive)', () => {
    expect(blastAt([])).toBe(0); expect(blastAt(['CROSSFIRE'])).toBeGreaterThan(0)
  })
  it('KABOOM: every blast reaches further and hits harder', () => {
    const near = (cheats: CheatId[]) => { const { sim, u } = man('khaki', cheats, 300, 300); sim.explode(400, 300, 60, 40, null, 0.5, 'olive'); return u.maxHp - u.hp }
    expect(near([])).toBe(0); expect(near(['KABOOM'])).toBeGreaterThan(0)
    const hit = (cheats: CheatId[]) => { const { sim, u } = man('khaki', cheats, 300, 300); sim.explode(320, 300, 60, 40, null, 0.5, 'olive'); return u.maxHp - u.hp }
    expect(hit(['KABOOM'])).toBeGreaterThan(hit([]) * 2)
  })
  it('M80S: every death goes off like a firecracker and hurts whoever stands close', () => {
    const sim = arena(); sim.setCheats(['M80S'])
    const a = place(sim, 'khaki', ['rifle'], 300, 300).members[0], b = place(sim, 'khaki', ['rifle'], 300 + CHEAT.m80Radius / 2, 300).members[0]
    sim.damage(a, 9999, 'melt', null); run(sim, 0.3)
    expect(b.maxHp - b.hp).toBeGreaterThan(0)
  })
  it('DICEROLL: now and then Command calls out a random code switching on', () => {
    const sim = arena(); sim.setCheats(['DICEROLL']); run(sim, CHEAT.diceEvery + 1)
    const said = sim.drainEvents().filter(e => e.e === 'radio').map((e: any) => e.text as string)
    expect(said.some(t => DICE_POOL.some(c => t === LINES.command.diceOn.replace('{code}', c)))).toBe(true)
  })
})

describe('Cheat codes: battle records', () => {
  it('switching codes is an order a saved game keeps, so watching it back plays out the same', () => {
    const sim = arena(); sim.log = []; sim.tick()
    orders.cheat(sim, ['GIANTS', 'IRONMEN'])
    expect(sim.cheats).toEqual(['GIANTS', 'IRONMEN']); expect(sim.log.some(([, c]) => c.c === 'cheat')).toBe(true)
  })
})

describe('Cheat codes: found in the console', () => {
  it('clicking the Codes box prints every valid code with console.log', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync('src/main.ts', 'utf8')
    expect(src).toMatch(/\$\('codeIn'\)\.addEventListener\('focus', \(\) => console\.log\([^\n]*CHEAT_IDS/)
  })
})

describe('code words found by winning skirmishes', () => {
  it('never gives BRASS, and gives every other word', () => {
    expect(FINDABLE).not.toContain('BRASS')
    expect(FINDABLE.length).toBe(CHEAT_IDS.length - 1)
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) seen.add(discoverCheat([], () => i / 200))
    expect([...seen].sort()).toEqual([...FINDABLE].sort())
  })
  it('gives a word not found yet while any are left, then any word', () => {
    const allButOne = FINDABLE.filter(c => c !== 'KABOOM')
    for (let i = 0; i < 20; i++) expect(discoverCheat(allButOne, Math.random)).toBe('KABOOM')
    for (let i = 0; i < 20; i++) expect(FINDABLE).toContain(discoverCheat(FINDABLE, Math.random))
  })
})
