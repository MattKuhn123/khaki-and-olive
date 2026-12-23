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
      "army": 0,
      "commander": 1
    },
    "winTime": 422
  },
  "c-mudlark": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.8333333333333334,
      "commander": 0.9166666666666666
    },
    "winTime": 255
  },
  "c-spillway": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 0.8333333333333334
    },
    "winTime": 284
  },
  "c-brickyard": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 1
    },
    "winTime": 265
  },
  "c-wellhead": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.5,
      "commander": 0.9166666666666666
    },
    "winTime": 380
  },
  "c-tripwire": {
    "tier": "medium",
    "win": {
      "grunts": 0.08333333333333333,
      "army": 0.8333333333333334,
      "commander": 0.9166666666666666
    },
    "winTime": 480
  },
  "c-lantern": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 453
  },
  "c-undertow": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 0.9166666666666666
    },
    "winTime": 283
  },
  "c-breakwire": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.5833333333333334,
      "commander": 1
    },
    "winTime": 268
  },
  "c-turnstile": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 1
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
    "winTime": 527
  },
  "c-stopwatch": {
    "tier": "too hard",
    "win": {
      "grunts": 0,
      "army": 0.25,
      "commander": 0.75
    }
  },
  "c-gully": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.25,
      "commander": 1
    },
    "winTime": 316
  },
  "c-alleycat": {
    "tier": "medium",
    "win": {
      "grunts": 0.08333333333333333,
      "army": 1,
      "commander": 1
    },
    "winTime": 464
  },
  "c-kingfisher": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0,
      "commander": 1
    },
    "winTime": 382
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
    "winTime": 263
  },
  "c-reveille": {
    "tier": "easy",
    "win": {
      "grunts": 1,
      "army": 1,
      "commander": 1
    },
    "winTime": 116
  }
}
