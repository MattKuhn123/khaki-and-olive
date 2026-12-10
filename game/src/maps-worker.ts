// Runs bot games for the map lab off the page's main thread, so the lab stays smooth.
// The page sends the map data to play on (edited or the game's own) and a list of seeds.
import { MAPS } from './data/maps'
import { allMissions } from './missions'
import { runLabGame } from './bot/lab-games'
import type { BotStyle } from './bot/bot'
import type { Plan } from './bot/plan'

interface Job { job: number; mission: string; map: unknown; seeds: number[]; style: BotStyle; plan?: Plan }
self.onmessage = (e: MessageEvent<Job>) => {
  const { job, mission, map, seeds, style, plan } = e.data
  // the map replaces (or joins) its entry in the list
  const i = MAPS.custom.findIndex(c => c.id === mission); if (i >= 0) MAPS.custom[i] = map as any; else MAPS.custom.push(map as any)
  const M = allMissions().find(m => m.id === mission)!
  try { for (const seed of seeds) (self as any).postMessage({ job, game: runLabGame(M, seed, style, plan) }) } catch (err) { (self as any).postMessage({ job, err: String((err as Error)?.stack ?? err) }) }
  ;(self as any).postMessage({ job, done: true })
}
