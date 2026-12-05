// Runs bot games for the map lab off the page's main thread, so the lab stays smooth.
// The page sends the map data to play on (edited or the game's own) and a list of seeds.
import { MAPS } from './data/maps'
import { allMissions } from './missions'
import { runLabGame } from './bot/lab-games'
import type { BotStyle } from './bot/bot'

interface Job { job: number; mission: string; map: unknown; seeds: number[]; style: BotStyle }
self.onmessage = (e: MessageEvent<Job>) => {
  const { job, mission, map, seeds, style } = e.data
  // a map made in the lab replaces (or joins) its entry in the list; the others swap their whole map
  if (mission.startsWith('c-')) { const i = MAPS.custom.findIndex(c => c.id === mission); if (i >= 0) MAPS.custom[i] = map as any; else MAPS.custom.push(map as any) } else (MAPS as any)[mission] = map
  const M = allMissions().find(m => m.id === mission)!
  for (const seed of seeds) (self as any).postMessage({ job, game: runLabGame(M, seed, style) })
  ;(self as any).postMessage({ job, done: true })
}
