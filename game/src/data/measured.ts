// Written by `npm run balance`: the difficulty tier the bots measured for each mission
// (see src/sim/difficulty.ts). The campaign lab and the map lab show it next to the tier
// each mission is meant to be. Don't edit by hand: run the balance report again.
import type { Tier } from '../sim/difficulty'

export interface Measured {
  tier: Tier | 'too hard'
  /** win rate of each toolkit's bot, 0..1 */
  win: { grunts: number; army: number; commander: number }
  /** average length of a win with the measured tier's toolkit, in seconds */
  winTime?: number
}

export const MEASURED_ON = '2026-12-07'
export const MEASURED: Record<string, Measured> = {
  "sandbox": {
    "tier": "medium",
    "win": {
      "grunts": 0.08333333333333333,
      "army": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 562
  },
  "frost": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.3333333333333333,
      "commander": 1
    },
    "winTime": 393
  },
  "c-mudlark": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 351
  },
  "c-spillway": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.5,
      "commander": 1
    },
    "winTime": 264
  },
  "c-brickyard": {
    "tier": "medium",
    "win": {
      "grunts": 0.08333333333333333,
      "army": 1,
      "commander": 1
    },
    "winTime": 614
  }
}
