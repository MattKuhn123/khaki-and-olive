// Written by `npm run balance`: the difficulty tier the bots measured for each mission
// (see src/sim/difficulty.ts). The campaign lab and the map lab show it next to the tier
// each mission is meant to be. Don't edit by hand: run the balance report again.
import type { Tier } from '../sim/difficulty'

export interface Measured {
  tier: Tier | 'too hard'
  /** win rate of each bot, 0..1 */
  win: { relaxed: number; steady: number; commander: number }
  /** average length of a win with the measured tier's bot, in seconds */
  winTime?: number
}

export const MEASURED_ON = '2026-12-24'
export const MEASURED: Record<string, Measured> = {
  "sandbox": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 191
  },
  "frost": {
    "tier": "medium",
    "win": {
      "relaxed": 0.44,
      "steady": 0.83,
      "commander": 1
    },
    "winTime": 439
  },
  "c-mudlark": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 350
  },
  "c-highwater": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 0.89
    },
    "winTime": 413
  },
  "c-brickyard": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 305
  },
  "c-wellhead": {
    "tier": "medium",
    "win": {
      "relaxed": 0.78,
      "steady": 0.92,
      "commander": 0.92
    },
    "winTime": 430
  },
  "c-quickstep": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 395
  },
  "c-lantern": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 0.92,
      "commander": 1
    },
    "winTime": 533
  },
  "c-undertow": {
    "tier": "medium",
    "win": {
      "relaxed": 0.25,
      "steady": 1,
      "commander": 1
    },
    "winTime": 278
  },
  "c-breakwire": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 443
  },
  "c-turnstile": {
    "tier": "medium",
    "win": {
      "relaxed": 0.67,
      "steady": 0.92,
      "commander": 1
    },
    "winTime": 420
  },
  "c-boardwalk": {
    "tier": "easy",
    "win": {
      "relaxed": 0.92,
      "steady": 1,
      "commander": 1
    },
    "winTime": 531
  },
  "c-stopwatch": {
    "tier": "too hard",
    "win": {
      "relaxed": 0,
      "steady": 0.33,
      "commander": 0.67
    }
  },
  "c-gully": {
    "tier": "medium",
    "win": {
      "relaxed": 0.78,
      "steady": 1,
      "commander": 1
    },
    "winTime": 361
  },
  "c-alleycat": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 522
  },
  "c-kingfisher": {
    "tier": "easy",
    "win": {
      "relaxed": 0.92,
      "steady": 0.92,
      "commander": 1
    },
    "winTime": 593
  },
  "c-stampede": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 526
  },
  "c-lastlight": {
    "tier": "medium",
    "win": {
      "relaxed": 0.38,
      "steady": 1,
      "commander": 1
    },
    "winTime": 292
  },
  "c-reveille": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 65
  },
  "c-kingpin": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 409
  }
}
