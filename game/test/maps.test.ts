// Mission ground plans: every mission reads where things are and what olive sends from
// src/data/maps.ts, which the map lab (/maps/) edits. These rules check the missions really
// follow that data, so a change made in the lab is the change you get in the game.
import { afterEach, describe, expect, it } from 'vitest'
import { MAPS } from '../src/data/maps'
import { STATS } from '../src/data/stats'
import { frostbite } from '../src/missions/frostbite'
import { sandbox } from '../src/missions/sandbox'
import { Sim } from '../src/sim/sim'
import { readFileSync } from 'node:fs'
import { applyEdit } from '../scripts/lab-patch'
import { issueFor, smallEdits } from '../src/ui/lab-send'
import ts from 'typescript'

/** The MAPS a maps.ts file's text holds, read the way the game would. */
const mapsIn = (text: string) => { const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText; const exports: any = {}; new Function('exports', js)(exports); return exports.MAPS }

const keep = JSON.parse(JSON.stringify(MAPS))
afterEach(() => { MAPS.sandbox = JSON.parse(JSON.stringify(keep.sandbox)); MAPS.frost = JSON.parse(JSON.stringify(keep.frost)); MAPS.bootcamp = JSON.parse(JSON.stringify(keep.bootcamp)) })
const oliveMen = (sim: Sim) => sim.units.filter(u => u.alive && u.side === 'olive')
const runTo = (sim: Sim, t: number) => { while (sim.t < t) sim.tick() }

describe('Mission ground plans (src/data/maps.ts, edited in the map lab)', () => {
  it('every mission starts with exactly the olive garrisons its plan lists, each man near his spot', () => {
    for (const [M, D] of [[sandbox, MAPS.sandbox], [frostbite, MAPS.frost]] as const) {
      const sim = new Sim(M, { seed: 1, noRifles: true })
      const planned = D.garrisons.flatMap(g => g.men).concat(M === sandbox ? MAPS.sandbox.patrol.men : [])
      // pillboxes and flak guns on the plan come with their own crews too
      const crews = (D.obstacles as any[]).reduce((n, o) => n + (o.k === 'pill' ? STATS.pillbox.crew : o.k === 'flak' ? STATS.flak.crew : 0), 0)
      expect(oliveMen(sim).length).toBe(planned.length + crews)
      for (const m of planned) expect(oliveMen(sim).some(u => u.kind === m.k && Math.hypot(u.x - m.x, u.y - m.y) < 30)).toBe(true)
    }
  })
  it('objectives, cover and sector lines come from the plan', () => {
    MAPS.sandbox.points[1].x = 900; MAPS.sandbox.sectors.xs = [500, 1000]
    MAPS.sandbox.obstacles = [...MAPS.sandbox.obstacles, { k: 'rock', x: 700, y: 700, r: 25 }]
    const sim = new Sim(sandbox, { seed: 1, noRifles: true })
    expect(sim.point('well').x).toBe(900)
    expect(sim.grid.cols).toBe(3)
    expect(sim.world.ob.some(o => o.k === 'rock' && o.x === 700 && o.y === 700 && o.r === 25)).toBe(true)
  })
  it('Sandbox waves come at the times in the wave table, with the men it lists, down the wave lanes', () => {
    MAPS.sandbox.waves = [{ at: 20, rifles: 2, mg: 1, bazooka: 0, tanks: 0, mortars: false }, { at: 30, rifles: 1, mg: 0, bazooka: 1, tanks: 0, mortars: false }]
    MAPS.sandbox.lanes = [300]
    const sim = new Sim(sandbox, { seed: 2, noRifles: true })
    runTo(sim, 19.9); expect(sim.ms.wave).toBe(0)
    runTo(sim, 20.1); expect(sim.ms.wave).toBe(1)
    expect(sim.transports.map(t => t.men.slice().sort())).toEqual([['mg', 'rifle', 'rifle']])
    expect(Math.abs(sim.transports[0].x - 300)).toBeLessThanOrEqual(30)
    runTo(sim, 29.9); expect(sim.ms.wave).toBe(1)
    runTo(sim, 30.1); expect(sim.ms.wave).toBe(2)
  })
  it('the Sandbox briefing counts the waves in the table', () => {
    MAPS.sandbox.waves = [{ at: 10, rifles: 1, mg: 0, bazooka: 0, tanks: 0, mortars: false }]
    expect(sandbox.briefing.short).toContain('one olive wave')
  })
  it('taking the Radio Mast shows every olive soldier for the seconds in the plan', () => {
    MAPS.sandbox.mastReveal = 30
    const sim = new Sim(sandbox, { seed: 1, noRifles: true })
    sim.script.captured(sim, Object.assign(sim.point('mast'), { owner: 'khaki' as const }))
    expect(sim.revealUntil - sim.t).toBe(30)
  })
  it('Frostbite ski waves come at the times in the ski table, from the side it names, with the men it lists', () => {
    MAPS.frost.ski = [{ at: 15, rifles: 2, mg: 1, bazooka: 2, from: 'west' }]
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
    MAPS.frost.powers = ['uav', 'arty']; MAPS.frost.standardPowers = ['arty']; MAPS.frost.medals.speed = [400, 500]
    expect(frostbite.powers).toEqual(['uav', 'arty'])
    expect(new Sim(frostbite, { seed: 1 }).powers).toEqual(['arty'])
    expect(frostbite.medals.speed).toEqual([400, 500])
  })
  it("the game's own plans are in good order: wave times rise, and everything sits on the map", () => {
    for (const D of [MAPS.sandbox, MAPS.frost]) {
      const waves = 'waves' in D ? (D as any).waves : (D as any).ski
      for (let i = 1; i < waves.length; i++) expect(waves[i].at).toBeGreaterThan(waves[i - 1].at)
      const on = (p: { x: number; y: number }) => p.x >= 0 && p.x <= 1500 && p.y >= 0 && p.y <= 950
      for (const p of [...D.points, ...D.garrisons.flatMap(g => g.men), ...Object.values(D.anchors)]) expect(on(p)).toBe(true)
      expect(D.standardPowers.every(p => D.powers.includes(p))).toBe(true)
    }
  })
  it('the map lab sends only what changed: moving a rock and editing a wave fits in the Send to game link', () => {
    const was = JSON.parse(JSON.stringify(MAPS.frost)), now = JSON.parse(JSON.stringify(MAPS.frost))
    const i = now.obstacles.findIndex((o: any) => o.k === 'rock')
    now.obstacles[i].x += 40; now.ski[0].rifles = 9; now.sectors.xs[0] = 300
    const edits = smallEdits('src/data/maps.ts', ['MAPS', 'frost'], now, was)
    expect(edits.map(e => e.path.slice(2).join('.')).sort()).toEqual([`obstacles.${i}.x`, 'sectors.xs.0', 'ski.0.rifles'])
    expect(issueFor('maps', 'Map lab', edits).onClipboard).toBe(false)
    let text = readFileSync('src/data/maps.ts', 'utf8')
    for (const e of edits) text = applyEdit(text, e).text
    expect(text).toContain(`{ k: 'rock', x: ${now.obstacles[i].x}, y: ${now.obstacles[i].y}, r: ${now.obstacles[i].r} }`)
    expect(text).toContain(`{ at: 55, rifles: 9, mg: 0, bazooka: 0, from: 'north' }`)
  })
  it('adding cover or taking a man out of a squad sends just that item, not the whole list', () => {
    const was = JSON.parse(JSON.stringify(MAPS.sandbox)), now = JSON.parse(JSON.stringify(MAPS.sandbox))
    now.obstacles.push({ k: 'rock', x: 700, y: 700, r: 20 }); now.garrisons[1].men.splice(2, 1)
    const edits = smallEdits('src/data/maps.ts', ['MAPS', 'sandbox'], now, was)
    expect(edits.length).toBe(2)
    expect(issueFor('maps', 'Map lab', edits).onClipboard).toBe(false)
    let text = readFileSync('src/data/maps.ts', 'utf8')
    for (const e of edits) text = applyEdit(text, e).text
    expect(text).toMatch(/\},\n      \{ k: 'rock', x: 700, y: 700, r: 20 \},\n    \],/) // added at the end of the cover list
    expect(text).not.toContain(`{ k: 'rifle', x: 1075, y: 515 }`)
  })
  it("boot camp's drills go back to the game too: a reworded line, two drills swapped, a man moved", () => {
    const was = JSON.parse(JSON.stringify(MAPS.bootcamp)), now = JSON.parse(JSON.stringify(MAPS.bootcamp))
    now.drills[0].tips.pick = "{Tap} Rifles 1, it's the card on the left."
    ;[now.drills[2], now.drills[3]] = [now.drills[3], now.drills[2]]
    now.drills[0].men[1].x = 777; now.gap = 4
    const edits = smallEdits('src/data/maps.ts', ['MAPS', 'bootcamp'], now, was)
    expect(issueFor('maps', 'Map lab', edits).onClipboard).toBe(false)
    let text = readFileSync('src/data/maps.ts', 'utf8')
    for (const e of edits) text = applyEdit(text, e).text
    expect(mapsIn(text).bootcamp).toEqual(now)
  })
})
