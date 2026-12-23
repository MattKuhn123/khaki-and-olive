// Maps made in the map lab: painted ground (rivers, ravines, fords, bridges, marsh, lakes, streets),
// buildings men can go into, the four goals any such map can have, and the extras Sandbox and Frostbite
// brought along (patrols, truck waves, mortars, objectives that matter, sapper bridges, a convoy's
// detour and late tank). Each map is plain data in MAPS.custom.
import { afterEach, describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { MAPS, type CustomMap } from '../src/data/maps'
import { legalSize, MAP_SIZE, overRecommended, resizeMap, resizeMarks } from '../src/data/map-size'
import { CANVAS_PX, resFor, TS } from '../src/render/terrain'
import { customMission, goalOf, waterPieces } from '../src/missions/custom'
import { finishJob } from '../src/sim/jobs'
import { allMissions } from '../src/missions'
import { runBotGame } from '../src/bot/bot'
import { Script } from '../src/missions/triggers'
import { Sim } from '../src/sim/sim'
import type { Unit } from '../src/sim/types'
import { smallEdits } from '../src/ui/lab-send'
import { orders } from '../src/sim/replay'
import { applyEdit } from '../scripts/lab-patch'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { arena, place, run } from './helpers'
import { segPointDist } from '../src/sim/geom'
import { onClifftop } from '../src/sim/world'

const P = (a: number[][]) => a.map(([x, y]) => ({ x, y }))
/** A small blank test map (900 x 600), khaki start in the south; `over` changes any part of it. */
function testMap(over: Partial<CustomMap> = {}): CustomMap {
  return {
    id: 'c-test', name: 'Test map', sub: '', biome: 'swamp', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }],
    anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 400, y: 550 }, rifles2: { x: 500, y: 550 } },
    tape: { x: 350, y: 500, w: 200, h: 90 }, garrisons: [], waves: [], entries: [{ x: 450, y: 15 }],
    goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
    briefing: { intro: 'Test', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['arty'], standardPowers: ['arty'],
    ...over,
  }
}
const saved = MAPS.custom.slice()
afterEach(() => { MAPS.custom = saved.slice() })
/** The test map as a mission, with nothing on it but what a test adds. */
function sim(over: Partial<CustomMap> = {}, rifles = false) {
  MAPS.custom = [...saved, testMap(over)]
  const s = new Sim(customMission('c-test'), { seed: 3, noRifles: !rifles, powers: ['arty'] })
  return s
}
const speed = (s: Sim, u: Unit) => (s as any).speedOf(u) as number
/** A river straight across the test map at y = 300, with a ford at x 200 and a bridge at x 700. */
const RIVER = { lines: [{ k: 'river' as const, w: 44, pts: P([[-10, 300], [910, 300]]) }], crossings: [{ k: 'ford' as const, x: 200, y: 300, r: 40 }, { k: 'bridge' as const, x: 700, y: 300, r: 36 }] }

describe('Rivers, lakes, fords and bridges', () => {
  it('a deep river stops everyone: the only ways over are the fords and bridges on it', () => {
    const s = sim(RIVER), W = s.world
    expect(W.pointBlocked(450, 300)).toBe(true)
    expect(W.pointBlocked(200, 300)).toBe(false)
    expect(W.pointBlocked(700, 300)).toBe(false)
    // a man sent across from the middle walks round to a crossing
    const path = W.findPath(450, 450, 450, 150, 'aggressive')
    expect(path.some(p => Math.abs(p.y - 300) < 30 && (Math.abs(p.x - 200) < 45 || Math.abs(p.x - 700) < 45))).toBe(true)
  })
  it('but you can see and shoot across it', () => {
    const s = sim(RIVER)
    expect(s.world.los({ x: 450, y: 250 }, { x: 450, y: 350 })).toBe(true)
  })
  it('a lake (an outline of water) blocks like a river; a bridge on its edge opens a way', () => {
    const m = testMap({ areas: [{ k: 'water', pts: P([[300, 200], [600, 200], [600, 400], [300, 400]]) }] })
    const pieces = waterPieces(m)
    expect(pieces.length).toBeGreaterThan(20)
    const s = sim({ areas: m.areas })
    expect(s.world.pointBlocked(450, 300)).toBe(true)
    expect(s.world.pointBlocked(450, 450)).toBe(false)
  })
  it(`wading a ford is slow, like marsh: men x${STATS.marsh.men}`, () => {
    const s = sim(RIVER)
    const wading = place(s, 'khaki', ['rifle'], 200, 300).members[0], dry = place(s, 'khaki', ['rifle'], 450, 450).members[0]
    expect(speed(s, wading) / speed(s, dry)).toBeCloseTo(STATS.marsh.men, 6)
  })
})

describe('Marsh', () => {
  const MARSH = { areas: [{ k: 'marsh' as const, pts: P([[300, 100], [600, 100], [600, 300], [300, 300]]) }] }
  it(`bogs men down to x${STATS.marsh.men} and nearly stops tanks (x${STATS.marsh.tank})`, () => {
    const s = sim(MARSH)
    const inn = place(s, 'khaki', ['rifle', 'tank'], 400, 200, 60).members, out = place(s, 'khaki', ['rifle', 'tank'], 100, 450, 60).members
    expect(speed(s, inn[0]) / speed(s, out[0])).toBeCloseTo(STATS.marsh.men, 6)
    expect(speed(s, inn[1]) / speed(s, out[1])).toBeCloseTo(STATS.marsh.tank, 6)
  })
  it(`so routes go round it: a marsh step counts x${STATS.marsh.pathCost} for men and x${STATS.marsh.tankPathCost} for tanks`, () => {
    const W = sim(MARSH).world, a = W.cellOf(450, 200), b = W.cellOf(100, 450)
    expect(W.cellCost(a, 'aggressive') / W.cellCost(b, 'aggressive')).toBeCloseTo(STATS.marsh.pathCost, 6)
    expect(W.cellCost(a, 'aggressive', true) / W.cellCost(b, 'aggressive', true)).toBeCloseTo(STATS.marsh.tankPathCost, 6)
  })
  it(`men and tanks in a marsh or a ford are easier to hit (x${STATS.marsh.hitChance}), either side, but not on a road through it`, () => {
    // the same shot, 60 px apart, with the target at (450, 200) in the marsh and without the marsh
    const chance = (over: Partial<CustomMap>, side: 'khaki' | 'olive', kind: 'rifle' | 'tank', at = { x: 450, y: 200 }) => {
      const s = sim(over), t = place(s, side, [kind], at.x, at.y).members[0], a = place(s, side === 'khaki' ? 'olive' : 'khaki', ['rifle'], at.x, at.y - 60).members[0]
      return (s as any).hitChance(a, t, 60) as number
    }
    for (const side of ['khaki', 'olive'] as const) for (const kind of ['rifle', 'tank'] as const) {
      expect(chance(MARSH, side, kind) / chance({}, side, kind), `${side} ${kind}`).toBeCloseTo(STATS.marsh.hitChance, 6)
    }
    const road = [{ k: 'road' as const, w: 18, pts: P([[450, 0], [450, 600]]) }]
    expect(chance({ ...MARSH, lines: road }, 'khaki', 'rifle')).toBe(chance({ lines: road }, 'khaki', 'rifle'))
    expect(chance(RIVER, 'khaki', 'rifle', { x: 200, y: 300 }) / chance({}, 'khaki', 'rifle', { x: 200, y: 300 }), 'ford').toBeCloseTo(STATS.marsh.hitChance, 6)
  })
  it('a road across the marsh is a causeway: as fast as a road on dry ground', () => {
    const s = sim({ ...MARSH, lines: [{ k: 'road', w: 18, pts: P([[450, 0], [450, 600]]) }] })
    const [inn, dry] = [200, 450].map(y => place(s, 'khaki', ['rifle'], 450, y).members[0])
    expect(speed(s, inn)).toBeCloseTo(speed(s, dry), 6)
  })
  it('and routes take the causeway: a road step across the marsh costs no more than a road step on dry ground', () => {
    const W = sim({ ...MARSH, lines: [{ k: 'road', w: 18, pts: P([[450, 0], [450, 600]]) }] }).world
    expect(W.cellCost(W.cellOf(450, 200), 'aggressive')).toBeCloseTo(W.cellCost(W.cellOf(450, 450), 'aggressive'), 6)
  })
})

describe('Roads', () => {
  // a road that bows off the straight line from (100, 500) to (800, 500) by `up` px
  const bow = (up: number) => ({ lines: [{ k: 'road' as const, w: 18, pts: P([[100, 500], [220, 500 - up], [680, 500 - up], [800, 500]]) }] })
  it(`men and tanks, either side, move x${STATS.roads.speed} as fast on a road`, () => {
    const s = sim(bow(100))
    for (const side of ['khaki', 'olive'] as const) for (const kind of ['rifle', 'tank'] as const) {
      const on = place(s, side, [kind], 450, 400).members[0], off = place(s, side, [kind], 450, 200).members[0]
      expect(speed(s, on) / speed(s, off), `${side} ${kind}`).toBeCloseTo(STATS.roads.speed, 6)
    }
  })
  it('squads take a road that gets them there sooner, and stay on it; they cut across when it goes too far round', () => {
    // the share of a route walked on the road, sampled every few px
    const onRoad = (up: number, heavy: boolean) => {
      const W = sim(bow(up)).world, from = { x: 100, y: 500 }, path = [from, ...W.findPath(from.x, from.y, 800, 500, 'aggressive', heavy)]
      let on = 0, all = 0
      for (let i = 1; i < path.length; i++) for (let k = 0; k < 20; k++) {
        const a = path[i - 1], b = path[i], t = (k + 0.5) / 20, d = Math.hypot(b.x - a.x, b.y - a.y) / 20
        all += d; if (W.onRoad({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) on += d
      }
      return on / all
    }
    const was = STATS.roads.speed
    try {
      STATS.roads.speed = 1.25 // the rule, whatever the lab says
      for (const heavy of [false, true]) { expect(onRoad(45, heavy)).toBeGreaterThan(0.8); expect(onRoad(330, heavy)).toBeLessThan(0.2) }
      STATS.roads.speed = 1
      expect(onRoad(45, false)).toBeLessThan(0.3)
    } finally { STATS.roads.speed = was }
  })
  it('convoy trucks keep their own speed on it', () => {
    const go = (k: number) => { const was = STATS.roads.speed; STATS.roads.speed = k; try { const s = sim({ ...bow(100), goal: { ...testMap().goal, type: 'escort', road: 0, trucks: 1, need: 1 } }); return s.ms.convoy.speed } finally { STATS.roads.speed = was } }
    expect(go(2)).toBe(go(1))
  })
})

describe('Buildings men can go into', () => {
  const HOUSE = { k: 'bld' as const, x: 400, y: 260, w: 80, h: 60, enter: true }
  it('men walk in; tanks have to go round', () => {
    const s = arena({ obstacles: [HOUSE] }), W = s.world
    expect(W.pointBlocked(440, 290)).toBe(false)
    expect(W.buildingAt({ x: 440, y: 290 })).toBeTruthy()
    const tankPath = W.findPath(440, 450, 440, 150, 'aggressive', true)
    for (const p of tankPath) expect(W.buildingAt(p)).toBeNull()
    const tank = place(s, 'khaki', ['tank'], 440, 290).members[0]
    run(s, 0.1)
    expect(W.buildingAt(tank)).toBeNull()
  })
  it(`a man inside is hard to hit from outside: x${STATS.buildings.hitChance}`, () => {
    const s = arena({ obstacles: [HOUSE] })
    const inside = place(s, 'olive', ['rifle'], 440, 300).members[0], shooter = place(s, 'khaki', ['rifle'], 440, 450).members[0]
    const open = place(s, 'olive', ['rifle'], 700, 300).members[0], shooter2 = place(s, 'khaki', ['rifle'], 700, 450).members[0]
    expect((s as any).hitChance(shooter, inside, 150) / (s as any).hitChance(shooter2, open, 150)).toBeCloseTo(STATS.buildings.hitChance, 5)
  })
  it('he sees out of the windows (and can be seen), but an empty building blocks sight like any other', () => {
    const s = arena({ obstacles: [HOUSE] })
    expect(s.world.los({ x: 440, y: 300 }, { x: 440, y: 450 })).toBe(true)
    expect(s.world.los({ x: 440, y: 200 }, { x: 440, y: 450 })).toBe(false)
  })
  it(`shells and flames hurt men inside more: blasts x${STATS.buildings.blast}, burns x${STATS.buildings.burn}`, () => {
    const s = arena({ obstacles: [HOUSE] })
    const inside = place(s, 'olive', ['rifle'], 440, 300).members[0], open = place(s, 'olive', ['rifle'], 700, 300).members[0]
    s.damage(inside, 10, 'burst', null); s.damage(open, 10, 'burst', null)
    expect((inside.maxHp - inside.hp) / (open.maxHp - open.hp)).toBeCloseTo(STATS.buildings.blast, 6)
    const in2 = place(s, 'olive', ['rifle'], 460, 300).members[0], open2 = place(s, 'olive', ['rifle'], 760, 300).members[0]
    s.damage(in2, 10, 'burn', null); s.damage(open2, 10, 'burn', null)
    expect((in2.maxHp - in2.hp) / (open2.maxHp - open2.hp)).toBeCloseTo(STATS.buildings.burn, 6)
  })
  it('a squad told to defend next to one goes inside it', () => {
    const s = arena({ obstacles: [HOUSE] })
    const sq = place(s, 'khaki', ['rifle', 'rifle', 'rifle'], 400, 450)
    s.issue(sq, 'defend', 440, 290, true)
    run(s, 25)
    expect(sq.members.filter(m => s.world.buildingAt(m)).length).toBeGreaterThanOrEqual(2)
  })
})

describe('The four goals', () => {
  it('take & hold: won once every objective is khaki and the waves are beaten; lost if olive takes the start', () => {
    const s = sim({ points: [...testMap().points, { id: 'hill', name: 'Hill', x: 450, y: 200, r: 50, owner: 'olive' }] })
    expect(s.mission.checkEnd(s)).toBeNull()
    s.point('hill').owner = 'khaki'
    expect(s.mission.checkEnd(s)).toBe('win')
    s.point('start').owner = 'olive'
    expect(s.mission.checkEnd(s)).toBe('lose')
  })
  it('survive: won when the clock runs out with the start still khaki', () => {
    const s = sim({ goal: { ...testMap().goal, type: 'survive', survive: 30 } })
    run(s, 29); expect(s.over).toBeNull()
    run(s, 2); expect(s.over?.result).toBe('win')
  })
  it(`destroy: men on a target with no olive within ${STATS.targets.guard} set a charge; ${STATS.targets.charge} seconds later it blows`, () => {
    const s = sim({ goal: { ...testMap().goal, type: 'destroy', targets: [{ name: 'Dump', x: 450, y: 200 }] } })
    s.script = new Script()
    place(s, 'khaki', ['rifle'], 450, 200 + STATS.targets.reach - 10)
    run(s, STATS.targets.charge - 1); expect(s.mission.targets!(s)[0].dead).toBe(false)
    run(s, 2); expect(s.mission.targets!(s)[0].dead).toBe(true)
    run(s, 0.1); expect(s.over?.result).toBe('win')
  })
  it('an olive soldier close by stops the charge', () => {
    const s = sim({ goal: { ...testMap().goal, type: 'destroy', targets: [{ name: 'Dump', x: 450, y: 200 }] } })
    s.script = new Script()
    const k = place(s, 'khaki', ['rifle'], 450, 230).members[0], o = place(s, 'olive', ['rifle'], 450, 200 - (STATS.targets.guard - 20)).members[0]
    k.hp = k.maxHp = o.hp = o.maxHp = 1e9 // neither can be shot away: only the olive man being near counts
    run(s, STATS.targets.charge + 2)
    expect(s.mission.targets!(s)[0].dead).toBe(false)
  })
  it('a target tells the screen what is happening: idle, charging (ticking) or blocked (olive too close)', () => {
    const mk = (olive: boolean) => {
      const s = sim({ goal: { ...testMap().goal, type: 'destroy', targets: [{ name: 'Dump', x: 450, y: 200 }] } })
      s.script = new Script()
      const k = place(s, 'khaki', ['rifle'], 450, 230).members[0]; k.hp = k.maxHp = 1e9
      if (olive) { const o = place(s, 'olive', ['rifle'], 450, 200 - (STATS.targets.guard - 20)).members[0]; o.hp = o.maxHp = 1e9 }
      return s
    }
    const a = mk(false); expect(a.mission.targets!(a)[0].state).toBe('idle'); run(a, 5)
    expect(a.mission.targets!(a)[0].state).toBe('charging'); expect(a.mission.targets!(a)[0].charge).toBeGreaterThan(0)
    const b = mk(true); run(b, 5); expect(b.mission.targets!(b)[0].state).toBe('blocked')
  })
  it(`blasts chip at targets too: ${STATS.targets.hp} points of damage and it goes up`, () => {
    const s = sim({ goal: { ...testMap().goal, type: 'destroy', targets: [{ name: 'Dump', x: 450, y: 200 }] } })
    for (let i = 0; i < 40 && !s.mission.targets!(s)[0].dead; i++) s.explode(450, 200, 44, 130, null, 0.5, 'khaki')
    expect(s.mission.targets!(s)[0].dead).toBe(true)
  })
  it('escort: trucks drive the chosen road; enough must reach its end, and losing too many loses', () => {
    const road = { k: 'road' as const, w: 18, pts: P([[450, 560], [450, 100]]) }
    const s = sim({ lines: [road], goal: { ...testMap().goal, type: 'escort', road: 0, trucks: 2, need: 2 } })
    const cv = s.ms.convoy
    expect(cv.alive().length).toBe(2)
    s.kill(cv.alive()[0].u, 'burst')
    expect(s.mission.checkEnd(s)).toBe('lose')
  })
  it('escort with no road to drive plays as take & hold', () => {
    expect(goalOf(testMap({ goal: { ...testMap().goal, type: 'escort' } }))).toBe('hold')
  })
})

describe('Olive waves', () => {
  it('each wave walks in at its entry at its time, and goes for what khaki holds', () => {
    const s = sim({ waves: [{ at: 10, rifles: 3, mg: 1, bazooka: 0, tanks: 1, from: 0 }] })
    run(s, 9); expect(s.units.filter(u => u.side === 'olive').length).toBe(0)
    run(s, 2)
    const olive = s.units.filter(u => u.side === 'olive')
    expect(olive.map(u => u.kind).sort()).toEqual(['mg', 'rifle', 'rifle', 'rifle', 'tank'])
    for (const u of olive) expect(Math.hypot(u.x - 450, u.y - 15)).toBeLessThan(150)
  })
})

describe('The maps that come with the game', () => {
  it('every mission is a map in the list, Sandbox and Frostbite first, numbered in list order from 1', () => {
    const all = allMissions()
    expect(all.map(m => m.id)).toEqual(MAPS.custom.map(c => c.id))
    expect(all.slice(0, 2).map(m => m.id)).toEqual(['sandbox', 'frost'])
    all.forEach((m, i) => expect(m.number).toBe(1 + i))
  })
  // Whether each real map is easy or hard to win is balance: the map lab's badges and the balance
  // report measure it. Here the bot only shows a lab map plays through, on the blank test map.
  it('the commander bot plays a lab map through to a win or a loss', () => {
    MAPS.custom = [...saved, testMap({
      points: [...testMap().points, { id: 'hill', name: 'Hill', x: 450, y: 200, r: 60, owner: 'olive' }],
      garrisons: [{ name: 'Hill', key: 'H', men: [{ k: 'rifle', x: 440, y: 190 }, { k: 'rifle', x: 460, y: 190 }] }],
      waves: [{ at: 30, rifles: 3, mg: 0, bazooka: 0, tanks: 0, from: 0 }],
    })]
    expect(['win', 'lose']).toContain(runBotGame(customMission('c-test'), 1000, 'commander').result)
  })
})

describe('Sending a new map to the game', () => {
  it('a map made in the lab goes into the list in src/data/maps.ts as one new item', () => {
    const before = MAPS.custom.slice(), now = [...before, testMap({ id: 'c-new' })]
    const edits = smallEdits('src/data/maps.ts', ['MAPS', 'custom'], now, before)
    expect(edits).toHaveLength(1)
    expect(edits[0].path).toEqual(['MAPS', 'custom', before.length])
    const text = readFileSync(join(__dirname, '../src/data/maps.ts'), 'utf8')
    const out = applyEdit(text, edits[0]).text
    expect(out).toContain("id: 'c-new'")
  })
})

describe('Map size', () => {
  const S = MAP_SIZE
  it(`a lab map can be ${S.minW} to ${S.maxW} wide and ${S.minH} to ${S.maxH} tall, in steps of ${S.step} (Sandbox is 1500 x 950)`, () => {
    expect(legalSize(1500, 950)).toEqual({ w: 1500, h: 950 })
    expect(legalSize(100, 99999)).toEqual({ w: S.minW, h: S.maxH })
    expect(legalSize(1733, 1010)).toEqual({ w: 1750, h: 1000 })
  })
  it(`up to ${S.recW} x ${S.recH} is recommended; past that the lab warns, and the ground is painted coarser so it still fits in a phone's canvas (${CANVAS_PX / 1e6}M pixels)`, () => {
    expect(overRecommended({ w: S.recW, h: S.recH })).toBe(false)
    expect(overRecommended({ w: S.recW + S.step, h: 950 })).toBe(true)
    expect(resFor(1500, 950, TS)).toBe(TS) // Sandbox-sized ground keeps full detail
    expect(S.maxW * S.maxH * resFor(S.maxW, S.maxH, TS) ** 2).toBeLessThanOrEqual(CANVAS_PX + 1)
  })
  it('the game plays on the chosen size: the ground, the sector grid and the edges all go with it', () => {
    const s = sim({ size: { w: 2000, h: 1200 }, sectors: { xs: [700, 1400], ys: [600] } })
    expect([s.W, s.H]).toEqual([2000, 1200])
    expect([s.world.W, s.world.H]).toEqual([2000, 1200])
    expect(s.grid.cols * s.grid.rows).toBe(6)
  })
  it('changing the size moves everything with the edges, and each thing keeps its own size', () => {
    const m = testMap({
      obstacles: [{ k: 'bld', x: 425, y: 275, w: 50, h: 50 }, { k: 'rock', x: 300, y: 300, r: 20 }],
      entries: [{ x: 450, y: 0 }], garrisons: [{ name: 'G', key: 'G', men: [{ k: 'rifle', x: 900, y: 600 }] }],
    })
    const big = resizeMap(m, 1800, 1200)
    expect(big.size).toEqual({ w: 1800, h: 1200 })
    expect(big.obstacles[0]).toMatchObject({ x: 875, y: 575, w: 50, h: 50 }) // centre 450,300 -> 900,600
    expect(big.obstacles[1]).toMatchObject({ x: 600, y: 600, r: 20 })
    expect(big.entries[0]).toEqual({ x: 900, y: 0 }) // still on the north edge
    expect(big.points[0]).toMatchObject({ x: 900, y: 1080, r: 50 }) // the start stays in the south
    expect(big.garrisons[0].men[0]).toMatchObject({ x: 1800, y: 1200 })
    expect(big.sectors).toEqual({ xs: [600, 1200], ys: [600] })
  })
  it('briefing marks move with the map too', () => {
    const marks = resizeMarks([{ k: 'ring', side: 'olive', x: 450, y: 300, rx: 60, ry: 40 }, { k: 'arrow', side: 'khaki', pts: [{ x: 450, y: 620 }, { x: 450, y: 300 }] }], { w: 900, h: 600 }, { w: 1800, h: 1200 })
    expect(marks[0]).toMatchObject({ x: 900, y: 600, rx: 60, ry: 40 })
    expect(marks[1]).toMatchObject({ pts: [{ x: 900, y: 1240 }, { x: 900, y: 600 }] })
  })
})

/** A ravine straight across the test map at y = 300, with a ford at x 200 and a bridge at x 700. */
const RAVINE = { lines: [{ k: 'ravine' as const, w: 52, pts: P([[-10, 300], [910, 300]]) }], crossings: [{ k: 'ford' as const, x: 200, y: 300, r: 40 }, { k: 'bridge' as const, x: 700, y: 300, r: 36 }] }
/** A convoy road over the ravine's bridge, and a detour that shares its start and goes round by the ford. */
const ROADS = [
  { k: 'road' as const, w: 17, pts: P([[700, 590], [700, 450], [700, 150], [700, 40]]) },
  { k: 'road' as const, w: 13, pts: P([[700, 590], [700, 450], [200, 420], [200, 150], [700, 40]]) },
]
const ESCORT = { goal: { type: 'escort' as const, survive: 600, road: 0, trucks: 2, need: 1, targets: [], detour: 1 } }
/** One olive wave far in the future, so a hold map isn't won before anything happens. */
const LATER = [{ at: 9999, rifles: 1, mg: 0, bazooka: 0, tanks: 0, from: 0 }]

describe('Ravines and dry washes', () => {
  it('a ravine stops everyone like a river: the only ways over are its fords and bridges', () => {
    const s = sim(RAVINE), W = s.world
    expect(W.pointBlocked(450, 300)).toBe(true)
    expect(W.pointBlocked(200, 300)).toBe(false)
    expect(W.pointBlocked(700, 300)).toBe(false)
    expect(W.ob.filter(o => o.k === 'gorge').length).toBeGreaterThan(10)
  })
  it('a ford over a ravine is a rough track down and up, no slower; a ford over a river is waded, slowly', () => {
    expect(sim(RAVINE).mission.marsh!.fords.length).toBe(0)
    expect(sim(RIVER).mission.marsh!.fords.length).toBe(1)
  })
  it('a dry wash is only painted: nothing stops you', () => {
    const s = sim({ lines: [{ k: 'wadi', w: 70, pts: P([[-10, 300], [910, 300]]) }] })
    expect(s.world.ob.length).toBe(0)
  })
})

/** A cliff across the test map at y = 300 from x 150 to x 750, high side to the north. A ford and a bridge
 *  dropped on it, to show they don't open it. */
const CLIFF = { lines: [{ k: 'cliff' as const, w: 18, pts: P([[750, 300], [150, 300]]) }], crossings: [{ k: 'ford' as const, x: 300, y: 300, r: 40 }, { k: 'bridge' as const, x: 600, y: 300, r: 36 }] }

describe('Cliffs', () => {
  it('nobody climbs a cliff anywhere along it, not even where a ford or a bridge is dropped on it', () => {
    const W = sim(CLIFF).world
    for (let x = 160; x <= 740; x += 10) expect(W.pointBlocked(x, 300)).toBe(true)
    expect(W.ob.filter(o => o.k === 'cliff').length).toBeGreaterThan(10)
    expect(W.ob.some(o => o.k === 'water' || o.k === 'gorge')).toBe(false)
  })
  it('so men and tanks sent across it walk round one of its ends', () => {
    const W = sim(CLIFF).world
    const round = (path: { x: number; y: number }[]) => path.some(p => Math.abs(p.y - 300) < 30 && (p.x < 150 || p.x > 750))
    expect(round(W.findPath(450, 450, 450, 150, 'aggressive'))).toBe(true)
    expect(round(W.findPath(450, 450, 450, 150, 'aggressive', true))).toBe(true)
  })
  it('a squad ordered up onto the high ground gets there round the end, never through the face', () => {
    const s = sim({ ...CLIFF, waves: LATER })
    const sq = place(s, 'khaki', ['rifle', 'rifle'], 450, 380)
    s.sectorOrder(sq, 'defend', { i: 1, j: 0 }, true)
    let through = false
    for (let t = 0; t < 90 * 4 && !sq.members.every(m => m.y < 280); t++) { run(s, 0.25); if (sq.members.some(m => m.x > 160 && m.x < 740 && Math.abs(m.y - 300) < 6)) through = true }
    expect(through).toBe(false)
    expect(sq.members.every(m => m.y < 280)).toBe(true)
  })
  it('but you can see and shoot across it', () => {
    expect(sim(CLIFF).world.los({ x: 450, y: 250 }, { x: 450, y: 350 })).toBe(true)
  })
  it('a thin cliff still has no gaps a man can slip through', () => {
    const W = sim({ lines: [{ k: 'cliff', w: 6, pts: P([[700, 120], [200, 480]]) }] }).world
    for (let k = 0; k <= 50; k++) expect(W.pointBlocked(700 - 10 * k, 120 + 7.2 * k)).toBe(true)
  })
  it('the briefing says so', () => {
    expect(sim(CLIFF).mission.briefing.rules.some((l: string) => /cliff/i.test(l))).toBe(true)
  })
})

/** A cliff straight through sector B1 (x 300-600, y 0-300) at y = 150, sticking out past both its sides. */
const SPLIT = { lines: [{ k: 'cliff' as const, w: 18, pts: P([[680, 150], [220, 150]]) }] }
const B1 = { i: 1, j: 0 }
describe('A sector cut in two by a cliff (or a river): orders go to the side you pressed', () => {
  it('pressing above the cliff means the top of B1, below it the bottom; a sector with no cliff in it is just the sector', () => {
    const s = sim({ ...SPLIT, waves: LATER })
    const top = s.sectorPick({ x: 450, y: 70 }), bottom = s.sectorPick({ x: 450, y: 250 })
    expect([top.i, top.j, bottom.i, bottom.j]).toEqual([1, 0, 1, 0])
    expect(top.part).not.toBe(bottom.part)
    expect(s.sectorPick({ x: 450, y: 450 }).part).toBeUndefined()
    // only that side counts as in the order's sector
    expect(s.inSec(top, { x: 450, y: 70 })).toBe(true); expect(s.inSec(top, { x: 450, y: 250 })).toBe(false)
  })
  it('Defend below the cliff: the squad takes cover below it and never goes round to the top', () => {
    const s = sim({ ...SPLIT, waves: LATER })
    const sq = place(s, 'khaki', ['rifle', 'rifle', 'rifle'], 450, 420)
    s.sectorOrder(sq, 'defend', s.sectorPick({ x: 450, y: 250 }), true)
    run(s, 30)
    for (const m of sq.members) { expect(m.y).toBeGreaterThan(150); expect(m.y).toBeLessThan(300) }
  })
  it('Defend above the cliff: the squad walks round its end and takes cover on top', () => {
    const s = sim({ ...SPLIT, waves: LATER })
    const sq = place(s, 'khaki', ['rifle', 'rifle', 'rifle'], 450, 420)
    s.sectorOrder(sq, 'defend', s.sectorPick({ x: 450, y: 70 }), true)
    run(s, 60)
    for (const m of sq.members) { expect(m.y).toBeLessThan(150); expect(m.x).toBeGreaterThan(300); expect(m.x).toBeLessThan(600) }
  })
  it('the order remembers the side, so a saved replay plays it back the same', () => {
    const s = sim({ ...SPLIT, waves: LATER }); s.log = []
    const sq = place(s, 'khaki', ['rifle'], 450, 420)
    const top = s.sectorPick({ x: 450, y: 70 })
    orders.sector(s, sq, 'defend', top)
    expect(sq.order.sector?.part).toBe(top.part)
    expect(s.log[0][1]).toMatchObject({ c: 'sector', i: 1, j: 0, part: top.part })
  })
})

describe('Olive patrols', () => {
  it('an olive squad with a route sets off for its second stop and walks the stops round; one without digs in', () => {
    const s = sim({ waves: LATER, garrisons: [
      { name: 'Patrol', key: 'P', men: [{ k: 'rifle', x: 150, y: 150 }, { k: 'rifle', x: 170, y: 150 }], route: P([[150, 150], [750, 150], [450, 250]]) },
      { name: 'Post', key: 'X', men: [{ k: 'rifle', x: 450, y: 100 }] },
    ] })
    const [patrol, post] = s.squads.filter(q => q.side === 'olive')
    expect(patrol.ai).toBe('patrol'); expect(post.ai).toBe('garrison')
    expect(patrol.order.x).toBeCloseTo(750, -1)
    run(s, 15)
    expect(s.aliveOf(patrol)[0].x).toBeGreaterThan(300)
    expect(Math.hypot(s.aliveOf(post)[0].x - 450, s.aliveOf(post)[0].y - 100)).toBeLessThan(25)
  })
})

describe('Olive waves: trucks and mortars', () => {
  it('a wave marked Truck rides in from a north-edge entry, five men a truck; from a side entry it walks', () => {
    const north = sim({ waves: [{ at: 5, rifles: 6, mg: 1, bazooka: 0, tanks: 0, from: 0, truck: true }] }); run(north, 5.1)
    expect(north.transports.map(t => t.men.length)).toEqual([5, 2])
    const side = sim({ entries: [{ x: 15, y: 200 }], waves: [{ at: 5, rifles: 6, mg: 1, bazooka: 0, tanks: 0, from: 0, truck: true }] }); run(side, 5.1)
    expect(side.transports.length).toBe(0); expect(side.ms.waveSquads.length).toBeGreaterThan(0)
  })
  it('a wave marked Mortar brings five shells down on what it is going for', () => {
    const s = sim({ waves: [{ at: 5, rifles: 2, mg: 0, bazooka: 0, tanks: 0, from: 0, mortars: true }] }); run(s, 5.1)
    expect(s.shells.length).toBe(5)
  })
  it('a mortar barrage starts at its time and comes back every 80 to 110 seconds, on what khaki holds', () => {
    const s = sim({ waves: LATER, barrage: 20, points: [...testMap().points, { id: 'hill', name: 'Hill', x: 450, y: 200, r: 60, owner: 'khaki' }] })
    run(s, 19.9); expect(s.shells.length).toBe(0)
    run(s, 0.2); expect(s.shells.length).toBe(4)
    expect(s.script.nextAt('mortars') - s.t).toBeGreaterThanOrEqual(79)
    expect(s.script.nextAt('mortars') - s.t).toBeLessThanOrEqual(110)
  })
})

describe('Objectives that matter when you take them', () => {
  const pts = (over: object) => [...testMap().points, { id: 'hill', name: 'Hill', x: 450, y: 200, r: 60, owner: 'olive' as const, ...over }]
  it('reveal: taking it reads the olive radio net, every olive soldier shows for that many seconds', () => {
    const s = sim({ points: pts({ reveal: 25 }) })
    s.script.captured(s, Object.assign(s.point('hill'), { owner: 'khaki' as const }))
    expect(s.revealUntil - s.t).toBe(25)
  })
  it('shelled: olive mortars come down on it a few seconds after khaki takes it', () => {
    const s = sim({ points: pts({ shelled: true }) })
    s.script.captured(s, Object.assign(s.point('hill'), { owner: 'khaki' as const }))
    run(s, 3.9); expect(s.shells.length).toBe(0)
    run(s, 0.3); expect(s.shells.length).toBe(5)
    for (const sh of s.shells) expect(Math.hypot(sh.x - 450, sh.y - 200)).toBeLessThan(130)
  })
})

describe("A convoy's detour and late tank", () => {
  it('engineers blowing the bridge on the convoy road send the trucks short of it round by the detour road', () => {
    const s = sim({ ...RAVINE, crossings: [RAVINE.crossings[0], { ...RAVINE.crossings[1], blow: true }], lines: [...RAVINE.lines, ...ROADS], ...ESCORT })
    const job = s.jobs.find(j => j.k === 'blowBridge')!
    finishJob(s, job)
    for (const t of s.ms.convoy.trucks) expect(t.route).toBe(s.ms.detour)
    expect(s.ms.detour.slow).toBe(STATS.convoy.trackSpeed)
  })
  it('with no detour road the trucks stay on theirs', () => {
    const s = sim({ ...RAVINE, crossings: [RAVINE.crossings[0], { ...RAVINE.crossings[1], blow: true }], lines: [...RAVINE.lines, ...ROADS], goal: { ...ESCORT.goal, detour: undefined } })
    const main = s.ms.convoy.main
    finishJob(s, s.jobs.find(j => j.k === 'blowBridge')!)
    for (const t of s.ms.convoy.trucks) expect(t.route).toBe(main)
  })
  it('a late tank comes in at its entry once the lead truck is far enough along', () => {
    const s = sim({ ...RAVINE, lines: [...RAVINE.lines, ...ROADS], entries: [{ x: 450, y: 15 }, { x: 885, y: 100 }], goal: { ...ESCORT.goal, tankAt: 0, tankFrom: 1 } })
    run(s, 0.1)
    const tank = s.units.find(u => u.side === 'olive' && u.kind === 'tank')!
    expect(Math.hypot(tank.x - 885, tank.y - 100)).toBeLessThan(60)
  })
  it('with no khaki base, the rally point stays a command post until every objective is khaki', () => {
    const s = sim({ ...RAVINE, lines: [...RAVINE.lines, ...ROADS], ...ESCORT, points: [{ id: 'end', name: 'End', x: 700, y: 60, r: 50, owner: 'olive' }] })
    expect(s.commandPosts().some(c => c.id === 'rally')).toBe(true)
    s.point('end').owner = 'khaki'
    expect(s.commandPosts().some(c => c.id === 'rally')).toBe(false)
  })
})

describe('Our own minefields (olive does not know them)', () => {
  const FIELD = { k: 'mines' as const, x: 450, y: 300, r: 90 }
  /** does a path from (450, 120) go through the field? */
  const crosses = (path: { x: number; y: number }[]) => [{ x: 450, y: 120 }, ...path].some((p, i, a) => i > 0 && segPointDist(a[i - 1].x, a[i - 1].y, p.x, p.y, 450, 300) < 80)
  it('olive men walk straight into a secret minefield; khaki men still go round it', () => {
    const s = sim({ obstacles: [{ ...FIELD, secret: true }] })
    const cut = (side: 'khaki' | 'olive') => crosses(s.world.findPath(450, 120, 450, 480, 'aggressive', false, side))
    expect(cut('olive')).toBe(true)
    expect(cut('khaki')).toBe(false)
  })
  it('an ordinary minefield: everyone goes round it where they can', () => {
    const s = sim({ obstacles: [FIELD] })
    for (const side of ['khaki', 'olive'] as const) expect(crosses(s.world.findPath(450, 120, 450, 480, 'aggressive', false, side))).toBe(false)
  })
  it('a map can set how many mines a field holds', () => {
    expect(sim({ obstacles: [{ ...FIELD, n: 23 }] }).jobs[0].mines!.length).toBe(23)
  })
})

describe('Phase two: an objective that shows up later', () => {
  const pts = [...testMap().points, { id: 'hill', name: 'Hill', x: 450, y: 200, r: 60, owner: 'olive' as const }, { id: 'hall', name: 'Hall', x: 200, y: 200, r: 60, owner: 'olive' as const, later: 20 }]
  const take = (s: Sim, id: string) => { const p = s.point(id); p.owner = 'khaki'; p.prog = 100 }
  it('it is not on the map at first', () => {
    const s = sim({ points: pts })
    expect(s.points.some(p => p.id === 'hall')).toBe(false)
  })
  it('it shows up (olive holds it) once every other objective has been khaki that long in a row, and holding them alone no longer wins', () => {
    const s = sim({ points: pts })
    take(s, 'hill')
    expect(s.mission.checkEnd(s)).toBeNull()
    run(s, 19); expect(s.points.some(p => p.id === 'hall')).toBe(false)
    run(s, 1.5)
    expect(s.point('hall').owner).toBe('olive')
    expect(s.mission.checkEnd(s)).toBeNull()
    take(s, 'hall')
    expect(s.mission.checkEnd(s)).toBe('win')
  })
  it('losing an objective starts the clock again', () => {
    const s = sim({ points: pts })
    take(s, 'hill'); run(s, 15)
    Object.assign(s.point('hill'), { owner: 'olive', prog: -100 }); run(s, 1)
    take(s, 'hill'); run(s, 15)
    expect(s.points.some(p => p.id === 'hall')).toBe(false)
  })
})

describe('Blowing the bridges cuts olive off', () => {
  // a ravine straight across the map with one blowable bridge: olive comes in from the north
  const CUT = { lines: RAVINE.lines, crossings: [{ ...RAVINE.crossings[1], blow: true }], waves: [{ at: 5, rifles: 2, mg: 0, bazooka: 0, tanks: 1, from: 0 }] }
  it('a fresh force comes in while there is a way over', () => {
    const s = sim(CUT)
    run(s, 6)
    expect(s.units.filter(u => u.side === 'olive').map(u => u.kind).sort()).toEqual(['rifle', 'rifle', 'tank'])
  })
  it('once the bridge is down, a force with no way from its entry to the fight stays away', () => {
    const s = sim(CUT)
    finishJob(s, s.jobs.find(j => j.k === 'blowBridge')!)
    run(s, 6)
    expect(s.units.filter(u => u.side === 'olive').length).toBe(0)
  })
})

describe('Convoy speed and where reinforcements arrive', () => {
  it(`a map can set its trucks' speed (left out: ${STATS.convoy.speed} px a second)`, () => {
    const road = { k: 'road' as const, w: 18, pts: P([[450, 560], [450, 100]]) }
    const go = (speed?: number) => sim({ lines: [road], goal: { ...testMap().goal, type: 'escort', road: 0, trucks: 1, need: 1, ...(speed ? { speed } : {}) } }).ms.convoy.speed
    expect(go()).toBe(STATS.convoy.speed)
    expect(go(STATS.convoy.speed * 2)).toBe(STATS.convoy.speed * 2)
  })
  it("with an arrival spot, the start area's reinforcements turn up there instead", () => {
    const s = sim({ anchors: { ...testMap().anchors, arrive: { x: 800, y: 560 } } })
    const post = s.commandPosts().find(c => c.id === 'start')!
    expect([post.x, post.y]).toEqual([800, 560])
  })
})

/** A hill in the middle of the test map (an 11-sided outline, 120 px round 450, 300). */
const HILL = { areas: [{ k: 'hill' as const, pts: Array.from({ length: 11 }, (_, i) => ({ x: 450 + Math.cos(i * Math.PI / 5.5) * 120, y: 300 + Math.sin(i * Math.PI / 5.5) * 120 })) }] }

describe('High ground: hills and clifftops', () => {
  const up = { x: 450, y: 300 }, flat = { x: 100, y: 100 }
  it(`whoever stands on a hill, either side, sees and shoots x${STATS.highGround.reach} as far; on the flat, no further than ever`, () => {
    const s = sim(HILL)
    for (const side of ['khaki', 'olive'] as const) for (const kind of ['rifle', 'tank'] as const) {
      const a = place(s, side, [kind], up.x, up.y).members[0], b = place(s, side, [kind], flat.x, flat.y).members[0]
      expect(s.sightOf(a) / s.sightOf(b), `${side} ${kind} sight`).toBeCloseTo(STATS.highGround.reach, 6)
      expect(s.rangeOf(a) / s.rangeOf(b), `${side} ${kind} range`).toBeCloseTo(STATS.highGround.reach, 6)
      expect(s.rangeOf(b)).toBe(STATS.weapons[b.weapon].range)
    }
  })
  it('a man on a hill hits an enemy who is too far off to hit back', () => {
    const far = STATS.weapons.rifle.range * (1 + STATS.highGround.reach) / 2
    const fight = (over: Partial<CustomMap>) => {
      const s = sim({ ...over, waves: LATER }), a = place(s, 'khaki', ['rifle'], up.x, up.y).members[0], e = place(s, 'olive', ['rifle'], up.x + far, up.y).members[0]
      for (const u of [a, e]) { u.stay = true; u.hp = 1e6 }
      s.revealUntil = 1e9
      run(s, 8)
      return { up: a.lastFired > 0, down: e.lastFired > 0 }
    }
    expect(fight(HILL)).toEqual({ up: true, down: false })
    expect(fight({})).toEqual({ up: false, down: false })
  })
  it(`shots from up there hit x${STATS.highGround.aim} as often, for either side; nobody is harder to hit or slower up there, and hills don't block sight`, () => {
    // a on the hill, e down on the flat
    const chance = (s: Sim, side: 'khaki' | 'olive') => { const a = place(s, side, ['rifle'], up.x, up.y).members[0], e = place(s, side === 'khaki' ? 'olive' : 'khaki', ['rifle'], up.x + 200, up.y).members[0]; return { out: (s as any).hitChance(a, e, 200), back: (s as any).hitChance(e, a, 200), pace: speed(s, a) } }
    for (const side of ['khaki', 'olive'] as const) {
      const hill = chance(sim(HILL), side), flat = chance(sim(), side)
      expect(hill.out / flat.out, side).toBeCloseTo(STATS.highGround.aim, 6)
      expect([hill.back, hill.pace], side).toEqual([flat.back, flat.pace])
    }
    expect(sim(HILL).world.los({ x: 200, y: 300 }, { x: 700, y: 300 })).toBe(true)
  })
  it('anyone can climb a hill, tanks too: the straight way over it stays open', () => {
    const W = sim(HILL).world
    for (const heavy of [false, true]) {
      expect(W.pointBlocked(up.x, up.y, heavy)).toBe(false)
      expect(W.findPath(200, 300, 700, 300, 'aggressive', heavy).length).toBeLessThanOrEqual(sim().world.findPath(200, 300, 700, 300, 'aggressive', heavy).length)
    }
  })
  it('a river through a hill runs in a valley: low ground along the water, high ground on both banks', () => {
    const W = sim({ ...HILL, lines: [{ k: 'river', w: 30, pts: P([[450, -10], [450, 610]]) }], crossings: [{ k: 'bridge', x: 450, y: 300, r: 36 }] }).world
    expect(W.onHigh({ x: 450, y: 300 }), 'on the bridge').toBe(false)
    for (const x of [380, 520]) expect(W.onHigh({ x, y: 300 }), `bank at ${x}`).toBe(true)
  })
  it('the top edge of a cliff is high ground, on its high side only and not past its ends', () => {
    // drawn left to right: the high side is to the north
    const cliff = (pts: number[][]) => sim({ lines: [{ k: 'cliff', w: 18, pts: P(pts) }] }).world
    const W = cliff([[250, 300], [650, 300]]), near = STATS.highGround.clifftop / 2
    expect(W.onHigh({ x: 450, y: 300 - near })).toBe(true)
    expect(W.onHigh({ x: 450, y: 300 - STATS.highGround.clifftop - 20 })).toBe(false)
    expect(W.onHigh({ x: 450, y: 300 + near })).toBe(false)
    expect(W.onHigh({ x: 200, y: 300 - near })).toBe(false)
    expect(cliff([[650, 300], [250, 300]]).onHigh({ x: 450, y: 300 - near }), 'flipped').toBe(false)
  })
  it('a river through a clifftop is low ground too: no bonus on the bridge over it', () => {
    const up = { y: 300 - STATS.highGround.clifftop / 2 }
    const W = sim({ lines: [{ k: 'cliff', w: 18, pts: P([[250, 300], [650, 300]]) }, { k: 'river', w: 30, pts: P([[450, -10], [450, 310]]) }], crossings: [{ k: 'bridge', x: 450, y: up.y, r: 36 }] }).world
    expect(W.onHigh({ x: 450, ...up })).toBe(false)
    expect(W.onHigh({ x: 380, ...up })).toBe(true)
  })
  it('round a bend in the cliff the high side stays the high side', () => {
    const line = P([[250, 400], [450, 200], [650, 400]])
    expect(onClifftop({ x: 450, y: 160 }, line, 90)).toBe(true)
    expect(onClifftop({ x: 450, y: 240 }, line, 90)).toBe(false)
  })
  it('the briefing says what high ground does', () => {
    expect(sim(HILL).mission.briefing.rules.some((l: string) => /hill/i.test(l))).toBe(true)
  })
})
