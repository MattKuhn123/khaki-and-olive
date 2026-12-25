// Written by `npm run balance`: the difficulty tier the bots measured for each mission
// (see src/sim/difficulty.ts). The campaign lab and the map lab show it next to the tier
// each mission is meant to be. Don't edit by hand: run the balance report again.
import type { Measured } from '../../data/measured'

export const MEASURED_ON = '2026-12-25'
export const MEASURED: Record<string, Measured> = {
  "c-millbrook": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 587
  },
  "c-thornwick": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 446
  }
}
