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

export const MEASURED_ON = '2026-12-26'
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
      "relaxed": 0.4166666666666667,
      "steady": 0.8333333333333334,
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
    "winTime": 349
  },
  "c-highwater": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 0.9166666666666666
    },
    "winTime": 412
  },
  "c-brickyard": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 302
  },
  "c-wellhead": {
    "tier": "medium",
    "win": {
      "relaxed": 0.75,
      "steady": 0.9166666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 436
  },
  "c-quickstep": {
    "tier": "easy",
    "win": {
      "relaxed": 0.9166666666666666,
      "steady": 1,
      "commander": 1
    },
    "winTime": 394
  },
  "c-lantern": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 0.9166666666666666,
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
    "winTime": 438
  },
  "c-turnstile": {
    "tier": "medium",
    "win": {
      "relaxed": 0.6666666666666666,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 420
  },
  "c-boardwalk": {
    "tier": "hard",
    "win": {
      "relaxed": 0.3333333333333333,
      "steady": 0.75,
      "commander": 1
    },
    "winTime": 356
  },
  "c-stopwatch": {
    "tier": "too hard",
    "win": {
      "relaxed": 0,
      "steady": 0.4166666666666667,
      "commander": 0.6666666666666666
    }
  },
  "c-gully": {
    "tier": "medium",
    "win": {
      "relaxed": 0.3333333333333333,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 344
  },
  "c-alleycat": {
    "tier": "easy",
    "win": {
      "relaxed": 0.9166666666666666,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 521
  },
  "c-kingfisher": {
    "tier": "easy",
    "win": {
      "relaxed": 0.8333333333333334,
      "steady": 0.9166666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 592
  },
  "c-stampede": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 549
  },
  "c-lastlight": {
    "tier": "medium",
    "win": {
      "relaxed": 0.16666666666666666,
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
