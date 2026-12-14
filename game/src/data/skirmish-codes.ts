// Skirmish battle codes the commander bot has won, so the Random battle button only deals maps
// that can be won with the full kit. Made by scripts/skirmish-check.ts (npm run skirmish): it builds
// each code's map, plays it with the commander bot, and keeps the codes it won without losing.
// Per ground: [code number, seconds the bot's win took]. The number alone makes the map (src/missions/skirmish.ts).
import type { Biome } from './maps'

export const SKIRMISH_CODES: Record<Biome, [number, number][]> = {
  desert: [
    [0, 440], [1, 514], [2, 360],
  ],
  alpine: [
    [0, 300], [1, 360], [2, 296], [3, 251], [4, 360],
  ],
  swamp: [
    [0, 430],
  ],
  urban: [
    [0, 580], [1, 360], [2, 355], [3, 340],
  ],
}
