// Emplacements: olive strongpoints the map maker places in the map lab.
//   pillbox   a concrete bunker with a crew (any unit on foot; MG or bazooka on the army maps) who never leave it. The weapon in the slit
//             says the answer: a tank for the MG, MGs to pin and riflemen to rush the bazookas, and a
//             flamer or an engineer's charge for either. Once its crew is dead it's an empty bunker.
//   flak gun  an anti-aircraft gun in a sandbag ring. While its crew lives, planes and drops called
//             within its reach may be shot down, and gunships in reach take fire. Artillery still
//             works. Blasts wreck it, engineers can blow it, and killing the crew silences it.
import { STATS } from '../data/stats'
import { LINES } from '../data/lines'
import type { Pt } from './geom'
import type { Sim } from './sim'
import type { Heli, Plane, Squad, Unit } from './types'

export interface Flak { id: number; x: number; y: number; reach: number; hp: number; dead: boolean; silent: boolean; crew: Squad; aim: number; cool: number }

const near = (a: Pt, b: Pt, r: number) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r

/** Put the crews into every pillbox and flak gun on the map, and list the flak guns. */
export function manEmplacements(sim: Sim): Flak[] {
  const flaks: Flak[] = []
  for (const o of sim.world.ob) {
    if (o.k === 'bld' && o.pill && o.own) continue // your own tower: empty until you send archers up
    if (o.k === 'bld' && o.pill) {
      const n = STATS.pillbox.crew, spots = Array.from({ length: n }, (_, i) => ({ x: o.x + (o.w * (i + 1)) / (n + 1), y: o.y + o.h * 0.6 }))
      const sq = sim.makeSquad('olive', 'olive', o.pill === 'mg' ? 'Pillbox MG' : o.pill === 'bazooka' ? 'Pillbox rockets' : `Pillbox ${STATS.units[o.pill]?.name ?? o.pill}`, 'P', spots, spots.map(() => o.pill!), { ai: 'garrison' })
      for (const m of sq.members) m.stay = true
    } else if (o.k === 'post' && o.post === 'aa') {
      const n = STATS.flak.crew, spots = Array.from({ length: n }, (_, i) => { const a = Math.PI * 0.35 + (i * Math.PI * 0.3); return { x: o.x + Math.cos(a) * 9, y: o.y + Math.sin(a) * 9 } })
      const crew = sim.makeSquad('olive', 'olive', 'Flak crew', 'F', spots, spots.map(() => 'rifle'), { ai: 'garrison' })
      for (const m of crew.members) m.stay = true
      flaks.push({ id: flaks.length + 1, x: o.x, y: o.y, reach: o.reach ?? STATS.flak.reach, hp: STATS.flak.hp, dead: false, silent: false, crew, aim: -Math.PI / 2, cool: 0 })
    }
  }
  return flaks
}

/** A flak gun that can still shoot: not wrecked, and someone left to work it. */
export const flakLive = (sim: Sim, f: Flak) => !f.dead && f.crew.members.some(m => m.alive)
/** The live flak guns that reach p. */
export const flakOver = (sim: Sim, p: Pt) => sim.flaks.filter(f => flakLive(sim, f) && near(f, p, f.reach))

/** Roll every live flak gun that reaches p: true if one of them shoots it down. */
function rollAt(sim: Sim, p: Pt) { let down = false; for (const _ of flakOver(sim, p)) if (sim.rand() < STATS.flak.shootDown) down = true; return down }

/** A supply drop or UAV called at p: is it shot down on the way in? */
export function dropShotDown(sim: Sim, p: Pt) { return rollAt(sim, p) }

/** Planes: the first time one flies into a gun's reach, that gun gets one shot at bringing it down. */
export function flakPlane(sim: Sim, pl: Plane) {
  if (pl.downAt != null) return
  for (const f of sim.flaks) {
    if (!flakLive(sim, f) || !near(f, pl, f.reach)) continue
    const rolled = (pl.flak ??= [])
    if (rolled.includes(f.id)) continue
    rolled.push(f.id)
    if (sim.rand() < STATS.flak.shootDown) {
      pl.downAt = sim.t
      sim.callout(pl.x, pl.y, LINES.callouts.shotDown, '#e27a3b')
      sim.radio(pl.kind === 'para' ? LINES.speakers.transport : pl.kind === 'napalm' ? LINES.speakers.napalm : LINES.speakers.bomber, pl.kind === 'para' ? LINES.air.transportHit : LINES.air.planeHit, { kind: 'loss' })
      return
    }
  }
}

/** Each tick: guns swing onto aircraft in reach, fire at them (tracers and noise), and chew up gunships. */
export function flakTick(sim: Sim, dt: number) {
  const F = STATS.flak
  for (const f of sim.flaks) {
    if (f.dead) continue
    if (!flakLive(sim, f)) {
      if (!f.silent) { f.silent = true; sim.callout(f.x, f.y - 24, LINES.callouts.flakSilenced, '#e6d39e'); sim.radio('HQ', LINES.command.flakCrewDown, { kind: 'good' }) }
      continue
    }
    const air: (Plane | Heli)[] = [...sim.planes.filter(p => p.downAt == null), ...sim.helis.filter(h => h.state !== 'down')]
    const tgt = air.filter(a => near(f, a, f.reach)).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]
    if (!tgt) continue
    f.aim = Math.atan2(tgt.y - f.y, tgt.x - f.x)
    const heli = 'state' in tgt
    if (heli) sim.hurtHeli(tgt as Heli, F.vsHeli * dt)
    f.cool -= dt
    if (f.cool <= 0) {
      f.cool = 0.18
      const ex = tgt.x + sim.R(-26, 26), ey = tgt.y + sim.R(-26, 26)
      sim.emit({ e: 'shot', x1: f.x + Math.cos(f.aim) * 22, y1: f.y + Math.sin(f.aim) * 22, x2: ex, y2: ey, side: 'olive', weapon: 'mg', hit: false, heavy: true, ...(heli ? { at: 'heli' as const } : {}) })
      if (sim.rand() < 0.35) sim.emit({ e: 'explosion', x: ex, y: ey, r: 10, small: true, air: true })
    }
  }
}

/** A blast from khaki chips any flak gun it reaches; at 0 hp the gun is wrecked and its crew with it. */
export function flakBlast(sim: Sim, x: number, y: number, r: number, dmg: number, side?: string | null) {
  if (side === 'olive') return
  for (const f of sim.flaks) {
    if (f.dead) continue
    const d = Math.hypot(f.x - x, f.y - y)
    if (d >= r + STATS.flak.size) continue
    f.hp -= dmg * (1 - Math.min(d, r) / (r + STATS.flak.size)) + 20
    if (f.hp <= 0) wreckFlak(sim, f)
  }
}

/** The gun is gone: crew dead, a wreck left in the sandbags. */
export function wreckFlak(sim: Sim, f: Flak) {
  if (f.dead) return
  f.dead = true; f.hp = 0
  for (const j of sim.jobs) if (j.flak && j.x === f.x && j.y === f.y) { j.done = true; j.doneAt = sim.t }
  for (const m of f.crew.members) if (m.alive) sim.kill(m, 'burst')
  sim.emit({ e: 'explosion', x: f.x, y: f.y, r: 40 })
  sim.emit({ e: 'decal', k: 'scorch', x: f.x, y: f.y, r: 30 })
  sim.callout(f.x, f.y - 24, LINES.callouts.flakDestroyed, '#e6d39e')
  sim.radio('HQ', LINES.command.flakScrap, { kind: 'good' })
}

/** Men in a pillbox or flak ring never walk anywhere. */
export const stays = (u: Unit) => !!u.stay
