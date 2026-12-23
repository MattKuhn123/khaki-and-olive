// Skirmish: a random battle on a map made on the spot, outside the campaign (src/missions/skirmish.ts).
// A battle code names one map; the Random button deals only codes the bot has won (src/data/skirmish-codes.ts).
import { describe, expect, it } from 'vitest'
import { MAPS, type Biome } from '../src/data/maps'
import { SKIRMISH_CODES } from '../src/data/skirmish-codes'
import { oliveProblems } from '../src/missions/custom'
import { UI } from '../src/data/ui-text'
import { STATS } from '../src/data/stats'
import { segPointDist } from '../src/sim/geom'
import { inPoly } from '../src/sim/world'
import { codeOfId, codeText, codeTraits, codesFor, dealCode, isSkirmishId, layoutProblems, parseCode, reachProblems, skirmishId, skirmishMap, SK_BIOMES, type SkCode } from '../src/missions/skirmish'

// a few codes on every ground, the same ones every run
const SAMPLE: SkCode[] = SK_BIOMES.flatMap(biome => [3, 17, 58].map(n => ({ biome, n })))

describe('Skirmish: battle codes', () => {
  it('a code is a ground word and a number, read however it is typed', () => {
    expect(codeText({ biome: 'desert', n: 42 })).toBe('DUNE-0042')
    for (const s of ['DUNE-0042', 'dune 42', 'Dune0042', ' dune-42 ']) expect(parseCode(s)).toEqual({ biome: 'desert', n: 42 })
    expect(parseCode('PEAK-7')?.biome).toBe('alpine'); expect(parseCode('MIRE-7')?.biome).toBe('swamp'); expect(parseCode('BRICK-7')?.biome).toBe('urban')
    expect(parseCode('TANK-0042')).toBeNull(); expect(parseCode('DUNE-12345')).toBeNull(); expect(parseCode('')).toBeNull()
  })
  it('the same code always makes the same map; another code makes another', () => {
    const c = { biome: 'swamp' as Biome, n: 17 }
    expect(JSON.stringify(skirmishMap(c))).toBe(JSON.stringify(skirmishMap({ ...c })))
    expect(JSON.stringify(skirmishMap({ biome: 'swamp', n: 18 }))).not.toBe(JSON.stringify(skirmishMap(c)))
  })
  it('a skirmish is never one of the campaign\'s maps, so it keeps no progress', () => {
    expect(isSkirmishId(skirmishId({ biome: 'urban', n: 5 }))).toBe(true)
    for (const m of MAPS.custom) expect(isSkirmishId(m.id)).toBe(false)
  })
})

describe('Skirmish: the maps follow the map rules', () => {
  const maps = SAMPLE.map(c => ({ c, m: skirmishMap(c) }))
  it('every map is big (2400 x 1600), on the code\'s ground, with the code\'s goal and difficulty', () => {
    for (const { c, m } of maps) {
      expect(m.size).toEqual({ w: 2400, h: 1600 })
      expect(m.biome).toBe(c.biome)
      expect(m.goal.type).toBe(codeTraits(c).goal); expect(m.tier).toBe(codeTraits(c).tier)
    }
  })
  it('no river, ravine or cliff runs right across the map, and nothing to take sits in water or on a cliff', () => {
    for (const { m } of maps) expect(layoutProblems(m)).toEqual([])
  })
  it('men and tanks can reach every objective from the start, and olive can get in from every entry', () => {
    for (const { m } of maps) expect(reachProblems(m)).toEqual([])
  })
  it('olive\'s steps all point at things the map really has', () => {
    for (const { m } of maps) expect(oliveProblems(m)).toEqual([])
  })
  it('khaki doesn\'t always start in the same place: edges, corners, sometimes mid-map', () => {
    const side = (m: ReturnType<typeof skirmishMap>) => { const b = m.points.find(p => p.base)!; return b.x < 300 ? 'W' : b.x > 2100 ? 'E' : b.y < 300 ? 'N' : b.y > 1300 ? 'S' : 'mid' }
    const sides = new Set(Array.from({ length: 40 }, (_, n) => side(skirmishMap({ biome: SK_BIOMES[n % 4], n }))))
    expect(sides.size).toBeGreaterThanOrEqual(4)
  })
  it('Skirmish has no intentional tricks: no wire, mines, traps, pillboxes, flak, rescues or engineers', () => {
    for (let n = 0; n < 40; n++) {
      const m = skirmishMap({ biome: SK_BIOMES[n % 4], n })
      expect(m.lines.some(l => l.k === 'wire' || l.k === 'traps')).toBe(false)
      expect(m.obstacles.some(o => o.k === 'mines' || o.k === 'pill' || o.k === 'flak' || o.k === 'gate')).toBe(false)
      expect(m.garrisons.some(g => g.ally)).toBe(false)
      expect(m.roster!.some(q => q.id === 'engineer')).toBe(false)
      expect(m.crossings.some(c => c.blow || c.broken || c.sappers)).toBe(false)
    }
  })
  it('Hold maps come in two phases: outer objectives first, then a main one shows up, and olive hits back when you take ground', () => {
    let n = 0
    while (codeTraits({ biome: 'desert', n }).goal !== 'hold') n++
    const m = skirmishMap({ biome: 'desert', n })
    expect(m.points.filter(p => p.later).length).toBe(1)
    expect(m.points.filter(p => !p.base && !p.later).length).toBeGreaterThanOrEqual(2)
    expect(m.olive!.some(st => st.when.k === 'captured')).toBe(true)
  })
  it('every map has at least two olive entries, an objective or targets or a road to drive, and a full squad roster', () => {
    for (const { m } of maps) {
      expect(m.entries.length).toBeGreaterThanOrEqual(2)
      expect(m.roster!.length).toBe(6)
      expect(m.points.some(p => p.base)).toBe(true)
      if (m.goal.type === 'destroy') expect(m.goal.targets.length).toBe(3)
      if (m.goal.type === 'escort') expect(m.lines[m.goal.road].k).toBe('road')
    }
  })
})

describe('Skirmish: hills', () => {
  const S = STATS.highGround.skirmish
  const hillsOf = (m: ReturnType<typeof skirmishMap>) => m.areas.filter(a => a.k === 'hill').map(a => a.pts)
  const maps = SAMPLE.map(c => ({ c, m: skirmishMap(c), hills: hillsOf(skirmishMap(c)) }))
  it('hills come up to the number set for the ground, and never in towns', () => {
    const want: Record<Biome, number> = { desert: STATS.highGround.skirmish.desert, alpine: STATS.highGround.skirmish.alpine, swamp: STATS.highGround.skirmish.swamp, urban: STATS.highGround.skirmish.urban }
    expect(want.urban).toBe(0)
    for (const { c, hills } of maps) {
      expect(hills.length).toBeLessThanOrEqual(Math.ceil(want[c.biome]))
      if (want[c.biome] >= 1) expect(hills.length, codeText(c)).toBeGreaterThan(0); else expect(hills.length).toBe(0)
    }
  })
  it('hills are only added: the rest of a code\'s map is the same with none', () => {
    const was = { ...S }
    try {
      Object.assign(S, { desert: 0, alpine: 0, swamp: 0 })
      for (const { c, m } of maps) expect(JSON.stringify(skirmishMap(c))).toBe(JSON.stringify({ ...m, areas: m.areas.filter(a => a.k !== 'hill') }))
    } finally { Object.assign(S, was) }
  })
  it('no hill covers an objective, the start, an entry, a crossing, a building or a guard, or touches water or a cliff', () => {
    for (const { c, m, hills } of maps) for (const h of hills) {
      const keep = [...m.points, ...m.goal.targets, ...m.entries, ...m.crossings, ...m.garrisons.flatMap(g => g.men), ...m.obstacles.filter(o => o.k === 'bld').map(o => ({ x: o.x + o.w / 2, y: o.y + o.h / 2 }))]
      expect(keep.filter(p => inPoly(p, h)), codeText(c)).toEqual([])
      const near = m.lines.filter(l => l.k !== 'road').flatMap(l => l.pts.slice(1).flatMap((b, i) => h.filter(p => segPointDist(l.pts[i].x, l.pts[i].y, b.x, b.y, p.x, p.y) < l.w / 2)))
      expect(near, codeText(c)).toEqual([])
    }
  })
  it('some hills have a job: most battles to take a place have one where a rifle outranges its guards', () => {
    const rifle = STATS.weapons.rifle.range, up = rifle * STATS.highGround.reach
    let n = 0, ok = 0
    for (let k = 0; k < 30; k++) {
      const m = skirmishMap({ biome: SK_BIOMES[k % 3], n: k }), at = [...m.points.filter(p => !p.base), ...m.goal.targets]
      if (!S[m.biome] || !at.length) continue
      n++
      if (hillsOf(m).some(h => at.some(t => { for (let a = 0; a < 6.28; a += 0.1) { const p = { x: t.x + Math.cos(a) * (rifle + up) / 2, y: t.y + Math.sin(a) * (rifle + up) / 2 }; if (inPoly(p, h)) return true } return false }))) ok++
    }
    expect(ok / n).toBeGreaterThan(0.8)
  })
})

describe('Skirmish: the Random button', () => {
  const list: Record<Biome, [number, number][]> = { desert: [[1, 400], [2, 500], [3, 450]], alpine: [[4, 300]], swamp: [], urban: [[9, 420]] }
  it('deals only codes on the checked list, narrowed by ground, goal and difficulty', () => {
    expect(codesFor(list, { biome: null, goal: null, tier: null }).length).toBe(5)
    expect(codesFor(list, { biome: 'desert', goal: null, tier: null }).every(c => c.biome === 'desert')).toBe(true)
    const g = codeTraits({ biome: 'desert', n: 1 }).goal
    expect(codesFor(list, { biome: null, goal: g, tier: null }).every(c => codeTraits(c).goal === g)).toBe(true)
    expect(dealCode(list, { biome: 'swamp', goal: null, tier: null }, Math.random)).toBeNull()
  })
  it('doesn\'t deal a map played lately while there are others to choose from', () => {
    const recent = ['DUNE-0001', 'DUNE-0002']
    for (let k = 0; k < 20; k++) expect(codeText(dealCode(list, { biome: 'desert', goal: null, tier: null }, Math.random, recent)!)).toBe('DUNE-0003')
    expect(dealCode(list, { biome: 'alpine', goal: null, tier: null }, Math.random, ['PEAK-0004'])).toEqual({ biome: 'alpine', n: 4 })
  })
  it('the checked list holds only real codes, each with the bot\'s win time inside 12 minutes', () => {
    for (const b of SK_BIOMES) for (const [n, t] of SKIRMISH_CODES[b]) {
      expect(Number.isInteger(n) && n >= 0 && n < 10000).toBe(true)
      expect(t).toBeGreaterThan(0); expect(t).toBeLessThanOrEqual(720)
    }
  })
})

describe('Skirmish: the names and lines are the menus lab\'s', () => {
  const N = UI.skNames as Record<string, string>, B = UI.skBrief as Record<string, string>
  /** Run with some words changed, then put them back. */
  const withWords = <T>(o: Record<string, string>, change: Record<string, string>, f: () => T): T => {
    const was = { ...o }; Object.assign(o, change)
    try { return f() } finally { Object.assign(o, was) }
  }
  /** Everything about a map but its words. */
  const bare = (m: ReturnType<typeof skirmishMap>) => JSON.stringify({ ...m, name: 0, sub: 0, briefing: 0 }, (k, v) => k === 'name' || k === 'banner' ? undefined : v)
  const lists = { operations: 'Moon', placesDesert: 'Crater', placesAlpine: 'Crater', placesSwamp: 'Crater', placesUrban: 'Crater', starts: 'Landing pad, Hangar' }

  it('changing the names, or how many there are, never moves anything on a map', () => {
    const points = 'Aa, Bb, Cc, Dd, Ee, Ff, Gg, Hh, Ii, Jj'
    for (const c of SAMPLE.filter((_, i) => i % 2 === 0)) {
      const before = skirmishMap(c)
      const long = withWords(N, { ...lists, pointsDesert: points, pointsAlpine: points, pointsSwamp: points, pointsUrban: points, targets: 'Xx, Yy, Zz' }, () => skirmishMap(c))
      expect(bare(long)).toBe(bare(before))
      expect(long.name).toBe(UI.skNames.operation.replace('{name}', 'Moon')); expect(long.sub).toBe('Crater')
      const used = [...long.points.filter(p => !p.base), ...long.goal.targets].map(p => p.name)
      expect(used.every(n => /^([A-J])[a-j]$|^(Xx|Yy|Zz)$/.test(n))).toBe(true); expect(new Set(used).size).toBe(used.length)
    }
  })
  it('the briefing and the banners say what the lab says', () => {
    let n = 0
    while (codeTraits({ biome: 'desert', n }).goal !== 'hold') n++
    const m = withWords(B, { intro: '{code}: {job}', hold: 'Seize {places}, then {last}!', counterTitle: 'Incoming' }, () => skirmishMap({ biome: 'desert', n }))
    expect(m.briefing.intro).toMatch(/^DUNE-\d{4}: Seize .+, then .+!$/)
    expect(m.olive!.some(st => st.banner?.[0] === 'Incoming')).toBe(true)
  })
  it('a ground\'s code word can change; the battle\'s id does not, so saved battles still open', () => {
    const c = { biome: 'desert' as Biome, n: 42 }, id = skirmishId(c)
    withWords(N, { codeDesert: 'Mars 1' }, () => {
      expect(codeText(c)).toBe('MARS-0042'); expect(parseCode('mars 42')).toEqual(c); expect(parseCode('DUNE-0042')).toBeNull()
      expect(skirmishId(c)).toBe(id); expect(codeOfId(id)).toEqual(c)
    })
  })
  it('no Skirmish word names the enemy\'s side', () => {
    for (const t of [...Object.values(N), ...Object.values(B)]) expect(t).not.toMatch(/olive|junta|khaki/i)
  })
})
