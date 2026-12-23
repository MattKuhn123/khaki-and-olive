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
    "winTime": 417
  },
  "c-mudlark": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.8333333333333334,
      "commander": 0.9166666666666666
    },
    "winTime": 293
  },
  "c-spillway": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 1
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
    "winTime": 299
  },
  "c-wellhead": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.5833333333333334,
      "commander": 0.9166666666666666
    },
    "winTime": 403
  },
  "c-tripwire": {
    "tier": "hard",
    "win": {
      "grunts": 0.16666666666666666,
      "army": 0.5833333333333334,
      "commander": 0.8333333333333334
    },
    "winTime": 376
  },
  "c-lantern": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 435
  },
  "c-undertow": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 275
  },
  "c-breakwire": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.4166666666666667,
      "commander": 1
    },
    "winTime": 289
  },
  "c-turnstile": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 1
    },
    "winTime": 420
  },
  "c-boardwalk": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 535
  },
  "c-stopwatch": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.4166666666666667,
      "commander": 0.8333333333333334
    },
    "winTime": 510
  },
  "c-gully": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.25,
      "commander": 1
    },
    "winTime": 317
  },
  "c-alleycat": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 463
  },
  "c-kingfisher": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0,
      "commander": 1
    },
    "winTime": 383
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
    "winTime": 117
  }
}
