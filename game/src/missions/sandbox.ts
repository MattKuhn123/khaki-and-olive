// Operation Sandbox: take the Radio Mast and the Well, then hold both through
// eight olive waves (the wave table is in src/data/maps.ts). Lose if olive overruns the khaki trucks.
import { STATS, type UnitKind } from '../data/stats'
import type { Sim } from '../sim/sim'
import { MAPS, type SandboxMap, type SandboxWave } from '../data/maps'
import { garrisons } from './garrisons'
import type { Chip, MissionDef } from './types'
import { pointShort } from './types'

/** Operation Sandbox's rules, played on a ground plan. The game plays them on MAPS.sandbox, which the
 *  map lab edits; the rulebook tests play them on a frozen copy (test/test-range.ts), so moving things
 *  around in the lab never breaks a rule. `over` sets plain fields such as the unit lab's specials. */
export function sandboxOn(M: () => SandboxMap, over: Partial<MissionDef> = {}): MissionDef {
  /** How many waves Sandbox has (from its ground plan). */
  const waveCount = () => M().waves.length
  /** When the first wave comes, in seconds. */
  const waveStart = () => M().waves[0]?.at ?? Infinity
  const NUMS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
  const wavesWord = () => { const n = waveCount(); return `${NUMS[n] ?? n} olive wave${n === 1 ? '' : 's'}` }
  // The gap before wave n+1: waves come at the times in the table.
  const waveGap = (n: number) => { const W = M().waves; return n < W.length ? Math.max(1, W[n].at - W[n - 1].at) : 1e9 }

  function waveSize(w: SandboxWave) { return w.rifles + w.mg + w.bazooka + w.tanks }

  function launchWave(sim: Sim) {
    const ms = sim.ms, n = ++ms.wave, w = M().waves[n - 1], LANES = M().lanes
    const men: UnitKind[] = [...Array(w.mg).fill('mg'), ...Array(w.bazooka).fill('bazooka'), ...Array(w.rifles).fill('rifle')]
    let i = 0
    while (men.length) { const load = men.splice(0, 5); sim.sendTransport(LANES[(n + i) % LANES.length] + sim.R(-30, 30), load, `Olive wave ${n}`, i); i++ }
    for (let k = 0; k < w.tanks; k++) {
      const x = LANES[(n + k + 1) % LANES.length] + sim.R(-20, 20)
      const sq = sim.makeSquad('olive', 'olive', `Olive armor ${n}`, 'X', [{ x, y: -30 - k * 60 }], ['tank'], { ai: 'assault' })
      ;(ms.waveSquads ??= []).push(sq)
      const tp = sim.waveTarget(); sim.issue(sq, 'attack', tp.x, tp.y, true)
    }
    sim.addCp(STATS.commandPoints.perWave)
    if (w.banner) sim.banner(w.banner[0], w.banner[1])
    const extras = [w.tanks ? `${w.tanks} tank${w.tanks > 1 ? 's' : ''}` : '', w.mg ? 'machine guns' : '', w.bazooka ? 'bazookas' : '', w.mortars ? 'mortars' : ''].filter(Boolean)
    sim.alert('CMD', `Contact north! Here they come${extras.length ? ', with ' + extras.join(', ') : ''}!`, 'wave')
    if (w.mortars) { const tp = sim.waveTarget(); for (let j = 0; j < 5; j++) sim.shells.push({ x: tp.x + sim.R(-80, 80), y: tp.y + sim.R(-70, 70), land: sim.t + 5 + j * 1.6 }) }
  }

  const def: MissionDef = {
    id: 'sandbox', number: 1, name: 'Operation Sandbox', sub: 'Dry wadi crossing', biome: 'Desert',
    get pitch() { return `Take the Radio Mast and the Well, then hold both through ${wavesWord()}.` },
    size: { w: 1500, h: 950 }, mapSeed: 1977,
    // The ground plan lives in src/data/maps.ts. Lines fit the ground: the Mast ridge is A1, the Well village C2, the trucks B4, the patrol B2.
    get sectors() { return M().sectors },
    get obstacles() { return M().obstacles },
    get points() { return M().points },
    get anchors() { return M().anchors },
    terrain: {
      biome: 'desert', seed: 42,
      wadis: [[{ x: 120, y: 690 }, { x: 420, y: 590 }, { x: 700, y: 450 }, { x: 1060, y: 170 }]],
      tracks: [
        { pts: [{ x: 580, y: 960 }, { x: 640, y: 760 }, { x: 980, y: 700 }, { x: 1120, y: 600 }], w: 16, ruts: true },
        { pts: [{ x: 1122, y: 380 }, { x: 1120, y: 250 }, { x: 1150, y: 120 }, { x: 1150, y: -10 }], w: 16 },
        { pts: [{ x: 1290, y: -10 }, { x: 1290, y: 120 }, { x: 1250, y: 300 }, { x: 1190, y: 440 }], w: 16 },
        { pts: [{ x: 366, y: 312 }, { x: 380, y: 450 }, { x: 480, y: 620 }, { x: 650, y: 780 }], w: 9 },
      ],
      get tape() { return { ...M().tape, label: 'KHAKI TRUCKS · COMMAND POST' } },
    },
    music: 'theme1', phoneCamera: { x: 520, y: 620 },
    get powers() { return M().powers },
    get standardPowers() { return M().standardPowers },
    get medals() { return M().medals },
    get tier() { return M().tier },
    ribbons: ['buster', 'bombs', 'rain', 'biggun', 'road', 'grunt'],
    briefing: {
      get short() { return `<h2>Operation Sandbox</h2><p>Grab the <b>Radio Mast</b> and the <b>Well</b>, then hold them through ${wavesWord()}. Riflemen are endless. Call in <b>specials</b> to break tough spots.</p>` },
      tip: 'MGs beat bazookas, bazookas beat tanks, tanks beat MGs.',
      get intro() { return `<h2>Operation Sandbox</h2><p>Olive holds a dry wadi crossing. Take the <b>Radio Mast</b> on the western ridge and the <b>Well</b> in the village, then hold both through ${wavesWord()}. If olive takes your trucks, you lose.</p>` },
      get rules() { return [
        'Your riflemen never run out: call a fresh squad whenever one is wiped out. Losing them costs nothing.',
        'Specials come from a small pool. Fall back brings them home and back into reserve; losing them is what costs you medals.',
        'Machine gunners shred bazookas. Bazookas kill tanks. Tanks roll over machine guns. Riflemen can swarm a tank with grenades, slowly and bloodily.',
        'The flamethrower burns men out of cover up close. Use it when a spot will not crack.',
        'Waves go for the points you hold, or your trucks if you hold none. Some bring tanks, MGs and bazookas.',
        `Taking the Mast reads the olive radio net: every olive soldier shows for ${M().mastReveal} seconds.`,
      ] },
    },
    setup(sim) {
      const ms = sim.ms, D = M()
      ms.wave = 0; ms.waveSquads = []; ms.patrol = D.patrol.route
      garrisons(sim, D.garrisons)
      const patrol = sim.makeSquad('olive', 'olive', 'Patrol', 'P', D.patrol.men.map(m => sim.world.openPoint(m.x, m.y)), D.patrol.men.map(m => m.k), { ai: 'patrol' })
      const to = D.patrol.route[1] ?? D.patrol.route[0]
      if (to) { patrol.wp = 1 % D.patrol.route.length; sim.issue(patrol, 'move', to.x, to.y, true) }
      const S = sim.script
      // the waves, at the times in the wave table
      S.every(waveGap, launchWave, { from: waveStart(), until: () => ms.wave >= waveCount(), name: 'wave' })
      // taking the Mast reads the olive radio net for a few seconds
      S.onCapture('mast', 'khaki', () => { sim.revealUntil = sim.t + D.mastReveal; sim.radio('CMD', `We're in their net! Olive marked for ${D.mastReveal} seconds. Make it count!`) }, 'mast bonus')
      // taking the Well brings olive mortars down on it four seconds later
      S.onCapture('well', 'khaki', () => {
        sim.banner('Mortars on the Well', 'Olive artillery is zeroing in. Spread out.'); sim.alert('CMD', 'Mortars on the Well! Spread out!', 'mortars')
        S.after(sim.t + 4, () => { const w = sim.point('well'); for (let i = 0; i < 5; i++) sim.shells.push({ x: w.x + sim.R(-90, 90), y: w.y + sim.R(-80, 80), land: sim.t + 1.6 + i * 1.8 }) }, 'well mortars')
      }, 'well captured')
      sim.radio('CMD', 'Troops, this is Command. Mast and Well. Take them. Move!')
    },
    tick() {},
    checkEnd(sim) {
      if (sim.point('rally').owner === 'olive') return 'lose'
      const both = sim.point('mast').owner === 'khaki' && sim.point('well').owner === 'khaki'
      if (both && sim.ms.wave >= waveCount() && !sim.transports.length && (sim.ms.waveSquads as any[]).every(sq => sim.aliveOf(sq).length === 0)) {
        const near = sim.units.some(s => s.alive && s.side === 'olive' && sim.points.some(p => !p.base && Math.hypot(s.x - p.x, s.y - p.y) < 230))
        if (!near) return 'win'
      }
      return null
    },
    hud(sim): Chip[] {
      const chips: Chip[] = []
      for (const p of sim.points) {
        const contested = p.k > 0 && p.o > 0
        const word = contested ? 'contested' : p.owner
        if (p.base && !contested && p.owner === 'khaki') continue
        chips.push({ text: `${p.name}: ${word}`, short: pointShort(p.name.replace('Radio ', ''), p.owner, contested), own: contested || (p.base && p.owner !== 'khaki') ? 'alert' : p.owner === 'neutral' ? '' : p.owner })
      }
      const ms = sim.ms
      if (ms.wave >= waveCount()) {
        const left = (ms.waveSquads as any[]).reduce((n, q) => n + sim.aliveOf(q).length, 0) + sim.transports.reduce((n, t) => n + t.men.length, 0)
        chips.push(left ? { text: `Final wave: ${left} left`, short: `${left} olive left`, own: 'alert' } : { text: 'Waves beaten', short: 'Waves done', own: 'khaki' })
      } else {
        const nx = Math.max(0, Math.ceil(sim.script.nextAt('wave') - sim.t))
        chips.push({ text: `Wave ${ms.wave + 1} of ${waveCount()} in ${nx}s`, short: `Wave ${ms.wave + 1} in ${nx}s`, own: nx <= 10 ? 'alert' : '' })
      }
      return chips
    },
    endText(sim, result) {
      if (result === 'win') return { title: 'Crossing secured', text: `The Mast and the Well are khaki, and all ${wavesWord()} are melted into the sand.` }
      return { title: 'Trucks overrun', text: 'Olive reached the khaki trucks. Keep a squad home when the waves come, and save bazookas for their tanks.' }
    },
  }
  return Object.defineProperties(def, Object.getOwnPropertyDescriptors(over))
}

/** Operation Sandbox as the game plays it. The unit lab writes `specials` into the braces. */
export const sandbox: MissionDef = sandboxOn(() => MAPS.sandbox, {})
