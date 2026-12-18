// Mission ground plans: every mission reads where things are and what olive sends from its plan.
// The game's plans are in src/data/maps.ts, which the map lab (/maps/) edits. The rules below are
// checked on the test range (test/test-range.ts), a frozen copy no lab touches, so changing a real
// map never breaks them. The game's own maps only get the checks any good map passes (at the end).
import { afterEach, describe, expect, it } from 'vitest'
import { MAPS } from '../src/data/maps'
import { STATS } from '../src/data/stats'
import { allMissions } from '../src/missions'
import { goalOf, oliveProblems } from '../src/missions/custom'
import { Sim } from '../src/sim/sim'
import { readFileSync } from 'node:fs'
import { applyEdit } from '../scripts/lab-patch'
import { issueFor, smallEdits } from '../src/ui/lab-send'
import ts from 'typescript'
import { RANGE, rangeFrostbite as frostbite, rangeSandbox as sandbox } from './test-range'

const RANGE_FILE = 'test/test-range.ts'
/** The RANGE a test-range.ts file's text holds, read the way the game would read its MAPS. */
const rangeIn = (text: string) => { const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText; const exports: any = {}; new Function('exports', 'require', js)(exports, () => new Proxy({}, { get: () => () => ({}) })); return exports.RANGE }
const keep = JSON.parse(JSON.stringify(RANGE))
afterEach(() => { for (const k of Object.keys(keep)) (RANGE as any)[k] = JSON.parse(JSON.stringify(keep[k])) })
const oliveMen = (sim: Sim) => sim.units.filter(u => u.alive && u.side === 'olive')
const runTo = (sim: Sim, t: number) => { while (sim.t < t) sim.tick() }

describe('Mission ground plans: the missions do what the plan says (on the test range)', () => {
  it('every mission starts with exactly the olive garrisons its plan lists, each man near his spot', () => {
    for (const [M, D] of [[sandbox, RANGE.sandbox], [frostbite, RANGE.frost]] as const) {
      const sim = new Sim(M, { seed: 1, noRifles: true })
      const planned = D.garrisons.flatMap(g => g.men)
      // pillboxes and flak guns on the plan come with their own crews too
      const crews = (D.obstacles as any[]).reduce((n, o) => n + (o.k === 'pill' ? STATS.pillbox.crew : o.k === 'flak' ? STATS.flak.crew : 0), 0)
      expect(oliveMen(sim).length).toBe(planned.length + crews)
      for (const m of planned) expect(oliveMen(sim).some(u => u.kind === m.k && Math.hypot(u.x - m.x, u.y - m.y) < 30)).toBe(true)
    }
  })
  it('objectives, cover and sector lines come from the plan', () => {
    RANGE.sandbox.points[1].x = 900; RANGE.sandbox.sectors.xs = [500, 1000]
    RANGE.sandbox.obstacles = [...RANGE.sandbox.obstacles, { k: 'rock', x: 700, y: 700, r: 25 }]
    const sim = new Sim(sandbox, { seed: 1, noRifles: true })
    expect(sim.point('well').x).toBe(900)
    expect(sim.grid.cols).toBe(3)
    expect(sim.world.ob.some(o => o.k === 'rock' && o.x === 700 && o.y === 700 && o.r === 25)).toBe(true)
  })
  it('Sandbox waves come at the times in the wave table, with the men it lists, by truck down from their entry', () => {
    RANGE.sandbox.waves = [{ at: 20, rifles: 2, mg: 1, bazooka: 0, tanks: 0, from: 0, truck: true }, { at: 30, rifles: 1, mg: 0, bazooka: 1, tanks: 0, from: 0, truck: true }]
    RANGE.sandbox.entries = [{ x: 300, y: 15 }]
    const sim = new Sim(sandbox, { seed: 2, noRifles: true })
    runTo(sim, 19.9); expect(sim.ms.wave).toBe(0)
    runTo(sim, 20.1); expect(sim.ms.wave).toBe(1)
    expect(sim.transports.map(t => t.men.slice().sort())).toEqual([['mg', 'rifle', 'rifle']])
    expect(Math.abs(sim.transports[0].x - 300)).toBeLessThanOrEqual(30)
    runTo(sim, 29.9); expect(sim.ms.wave).toBe(1)
    runTo(sim, 30.1); expect(sim.ms.wave).toBe(2)
  })
  it('the Sandbox briefing rules count the waves in the table', () => {
    RANGE.sandbox.waves = [{ at: 10, rifles: 1, mg: 0, bazooka: 0, tanks: 0, from: 0 }]
    expect(sandbox.briefing.rules.join(' ')).toContain('one enemy wave is beaten')
  })
  it('taking the Radio Mast shows every olive soldier for the seconds in the plan', () => {
    RANGE.sandbox.points.find(p => p.id === 'mast')!.reveal = 30
    const sim = new Sim(sandbox, { seed: 1, noRifles: true })
    sim.script.captured(sim, Object.assign(sim.point('mast'), { owner: 'khaki' as const }))
    expect(sim.revealUntil - sim.t).toBe(30)
  })
  it('Frostbite waves come at the times in the wave table, from the entry it names, with the men it lists', () => {
    RANGE.frost.waves = [{ at: 15, rifles: 2, mg: 1, bazooka: 2, tanks: 0, from: 2 }] // entry 3: the west slope
    const sim = new Sim(frostbite, { seed: 3, noRifles: true })
    const before = oliveMen(sim).length
    runTo(sim, 14.9); expect(sim.ms.wave).toBe(0)
    runTo(sim, 15.1); expect(sim.ms.wave).toBe(1)
    const ski = sim.ms.waveSquads[0], men = ski.members
    expect(oliveMen(sim).length - before).toBe(5)
    expect(men.map((u: any) => u.kind).sort()).toEqual(['bazooka', 'bazooka', 'mg', 'rifle', 'rifle'])
    expect(Math.min(...men.map((u: any) => u.x))).toBeLessThan(120) // the west slope
  })
  it('Frostbite medals, powers and standard issue come from the plan', () => {
    RANGE.frost.powers = ['uav', 'arty']; RANGE.frost.standardPowers = ['arty']; RANGE.frost.medals.speed = [400, 500]
    expect(frostbite.powers).toEqual(['uav', 'arty'])
    expect(new Sim(frostbite, { seed: 1 }).powers).toEqual(['arty'])
    expect(frostbite.medals.speed).toEqual([400, 500])
  })
})

describe('Sending map changes to the game (tried on a copy of the test range file)', () => {
  it('the map lab sends only what changed: moving a rock and editing a wave fits in the Send to game link', async () => {
    const was = JSON.parse(JSON.stringify(RANGE.frost)), now = JSON.parse(JSON.stringify(RANGE.frost))
    const i = now.obstacles.findIndex((o: any) => o.k === 'rock')
    now.obstacles[i].x += 40; now.waves[0].rifles = 9; now.sectors.xs[0] = 300
    const edits = smallEdits(RANGE_FILE, ['RANGE', 'frost'], now, was)
    expect(edits.map(e => e.path.slice(2).join('.')).sort()).toEqual([`obstacles.${i}.x`, 'sectors.xs.0', 'waves.0.rifles'])
    expect((await issueFor('maps', 'Map lab', edits)).onClipboard).toBe(false)
    let text = readFileSync(RANGE_FILE, 'utf8')
    for (const e of edits) text = applyEdit(text, e).text
    expect(text).toContain(`{ k: 'rock', x: ${now.obstacles[i].x}, y: ${now.obstacles[i].y}, r: ${now.obstacles[i].r} }`)
    expect(text).toContain(`{ at: 55, rifles: 9, mg: 0, bazooka: 0, tanks: 0, from: 0 }`)
  })
  it('adding cover or taking a man out of a squad sends just that item, not the whole list', async () => {
    const was = JSON.parse(JSON.stringify(RANGE.sandbox)), now = JSON.parse(JSON.stringify(RANGE.sandbox))
    now.obstacles.push({ k: 'rock', x: 700, y: 700, r: 20 }); now.garrisons[1].men.splice(2, 1)
    const edits = smallEdits(RANGE_FILE, ['RANGE', 'sandbox'], now, was)
    expect(edits.length).toBe(2)
    expect((await issueFor('maps', 'Map lab', edits)).onClipboard).toBe(false)
    let text = readFileSync(RANGE_FILE, 'utf8')
    for (const e of edits) text = applyEdit(text, e).text
    expect(text).toMatch(/\},\n      \{ k: 'rock', x: 700, y: 700, r: 20 \},\n    \],/) // added at the end of the cover list
    expect(text).not.toContain(`{ k: 'rifle', x: 1075, y: 515 }`)
  })
  it("boot camp's drills go back to the game too: a reworded line, two drills swapped, a man moved", async () => {
    const was = JSON.parse(JSON.stringify(RANGE.bootcamp)), now = JSON.parse(JSON.stringify(RANGE.bootcamp))
    const att = now.drills.find((d: { k: string }) => d.k === 'attack')
    att.tips.pick = "{Tap} Rifles 1, it's the card on the left."
    ;[now.drills[2], now.drills[3]] = [now.drills[3], now.drills[2]]
    att.men[1].x = 777; now.gap = 4
    const edits = smallEdits(RANGE_FILE, ['RANGE', 'bootcamp'], now, was)
    expect((await issueFor('maps', 'Map lab', edits)).onClipboard).toBe(false)
    let text = readFileSync(RANGE_FILE, 'utf8')
    for (const e of edits) text = applyEdit(text, e).text
    expect(rangeIn(text).bootcamp).toEqual(now)
  })
})

// The maps Matt makes and changes in the map lab. Only what any good map needs: nothing here
// depends on where things are or how many olive there are.
describe("The game's own maps (whatever the map lab makes of them)", () => {
  const plans = () => MAPS.custom.map(c => [c.id, c] as const)
  for (const m of allMissions()) describe(m.name, () => {
    it('loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch', () => {
      const sim = new Sim(m, { seed: 1, noRifles: true, events: false })
      expect(m.checkEnd(sim)).toBeNull()
      for (let i = 0; i < 60 * 60 && !sim.over; i++) sim.tick()
      expect(sim.t).toBeGreaterThan(5)
    })
    it('has a goal: an objective to take or a job to do, and a khaki start', () => {
      const plan = plans().find(([id]) => id === m.id)![1] as any
      const win = goalOf(plan)
      if (win === 'hold') expect(m.points.some(p => !p.base)).toBe(true)
      if (win === 'destroy') expect(plan.goal.targets.length).toBeGreaterThan(0)
      if (win === 'survive') expect(plan.goal.survive).toBeGreaterThan(0)
      expect(m.anchors.rally).toBeDefined()
    })
    it('everything sits on the map, and every olive step points at things the map has', () => {
      const plan = plans().find(([id]) => id === m.id)![1] as any
      const on = (p: { x: number; y: number }) => p.x >= 0 && p.x <= m.size.w && p.y >= 0 && p.y <= m.size.h
      for (const p of [...plan.points, ...plan.garrisons.flatMap((g: any) => g.men), ...Object.values(plan.anchors) as any[]]) expect(on(p), `${p.id ?? p.k ?? ''} at ${p.x}, ${p.y}`).toBe(true)
      expect(oliveProblems(plan)).toEqual([])
    })
    it('Standard issue only picks powers the quartermaster offers', () => {
      expect(m.standardPowers.every(p => m.powers.includes(p))).toBe(true)
    })
  })
})
