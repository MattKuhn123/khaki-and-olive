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

export const MEASURED_ON = '2026-12-23'
export const MEASURED: Record<string, Measured> = {
  "sandbox": {
    "tier": "too hard",
    "win": {
      "grunts": 0,
      "army": 0.08333333333333333,
      "commander": 0.08333333333333333
    }
  },
  "frost": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.16666666666666666,
      "commander": 1
    },
    "winTime": 424
  },
  "c-mudlark": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 266
  },
  "c-spillway": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 0.8333333333333334
    },
    "winTime": 291
  },
  "c-brickyard": {
    "tier": "medium",
    "win": {
      "grunts": 0.08333333333333333,
      "army": 1,
      "commander": 1
    },
    "winTime": 279
  },
  "c-wellhead": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.6666666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 460
  },
  "c-tripwire": {
    "tier": "hard",
    "win": {
      "grunts": 0.08333333333333333,
      "army": 0.75,
      "commander": 0.8333333333333334
    },
    "winTime": 383
  },
  "c-lantern": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 1
    },
    "winTime": 455
  },
  "c-undertow": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 0.9166666666666666
    },
    "winTime": 273
  },
  "c-breakwire": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.5,
      "commander": 1
    },
    "winTime": 273
  },
  "c-turnstile": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 420
  },
  "c-boardwalk": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 1
    },
    "winTime": 519
  },
  "c-stopwatch": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.3333333333333333,
      "commander": 0.9166666666666666
    },
    "winTime": 508
  },
  "c-gully": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.4166666666666667,
      "commander": 1
    },
    "winTime": 273
  },
  "c-alleycat": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 1
    },
    "winTime": 466
  },
  "c-kingfisher": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.08333333333333333,
      "commander": 1
    },
    "winTime": 373
  },
  "c-stampede": {
    "tier": "easy",
    "win": {
      "grunts": 1,
      "army": 1,
      "commander": 1
    },
    "winTime": 582
  },
  "c-lastlight": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0,
      "commander": 1
    },
    "winTime": 258
  },
  "c-reveille": {
    "tier": "easy",
    "win": {
      "grunts": 1,
      "army": 1,
      "commander": 1
    },
    "winTime": 104
  }
}
