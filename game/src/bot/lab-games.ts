// Bot games for the map and mission lab's report: the usual bot result, plus where khaki
// men fell (by sector) and which olive wave was out when they did.
import type { MissionDef } from '../missions/types'
import { sectorName } from '../sim/sectors'
import type { Sim } from '../sim/sim'
import { runBotGame, type BotStyle, type GameResult } from './bot'
import type { Plan } from './plan'

export interface LabGame extends GameResult {
  /** khaki men lost in each sector, e.g. { C2: 14 } */
  fellIn: Record<string, number>
  /** khaki men lost while each olive wave was the latest one out (0 = before the first wave) */
  fellInWave: Record<number, number>
}

export function runLabGame(mission: MissionDef, seed: number, style: BotStyle, plan?: Plan): LabGame {
  const fellIn: Record<string, number> = {}, fellInWave: Record<number, number> = {}
  const watch = (sim: Sim) => {
    const kill = sim.kill.bind(sim)
    sim.kill = (u, how, src) => {
      if (u.alive && u.side === 'khaki' && u.kind !== 'truck') {
        const s = sectorName(sim.sectorOf(u)); fellIn[s] = (fellIn[s] ?? 0) + 1
        const w = sim.ms.wave ?? 0; fellInWave[w] = (fellInWave[w] ?? 0) + 1
      }
      return kill(u, how, src)
    }
  }
  return { ...runBotGame(mission, seed, style, 30 * 60, watch, plan), fellIn, fellInWave }
}
