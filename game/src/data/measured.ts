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

export const MEASURED_ON = '2026-12-24'
export const MEASURED: Record<string, Measured> = {
  "sandbox": {
    "tier": "too hard",
    "win": {
      "grunts": 0,
      "army": 0.25,
      "commander": 0.25
    }
  },
  "frost": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.6666666666666666,
      "commander": 1
    },
    "winTime": 419
  },
  "c-mudlark": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.8333333333333334,
      "commander": 1
    },
    "winTime": 214
  },
  "c-highwater": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.3333333333333333,
      "commander": 0.9166666666666666
    },
    "winTime": 246
  },
  "c-brickyard": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 1
    },
    "winTime": 246
  },
  "c-wellhead": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.6666666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 364
  },
  "c-quickstep": {
    "tier": "medium",
    "win": {
      "grunts": 0.3333333333333333,
      "army": 1,
      "commander": 1
    },
    "winTime": 394
  },
  "c-lantern": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 1,
      "commander": 1
    },
    "winTime": 417
  },
  "c-undertow": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 266
  },
  "c-breakwire": {
    "tier": "medium",
    "win": {
      "grunts": 0,
      "army": 0.8333333333333334,
      "commander": 1
    },
    "winTime": 377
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
      "army": 1,
      "commander": 1
    },
    "winTime": 432
  },
  "c-stopwatch": {
    "tier": "too hard",
    "win": {
      "grunts": 0,
      "army": 0.08333333333333333,
      "commander": 0.6666666666666666
    }
  },
  "c-gully": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.75,
      "commander": 0.9166666666666666
    },
    "winTime": 273
  },
  "c-alleycat": {
    "tier": "medium",
    "win": {
      "grunts": 0.08333333333333333,
      "army": 1,
      "commander": 1
    },
    "winTime": 457
  },
  "c-kingfisher": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0.5,
      "commander": 0.9166666666666666
    },
    "winTime": 332
  },
  "c-stampede": {
    "tier": "easy",
    "win": {
      "grunts": 1,
      "army": 1,
      "commander": 1
    },
    "winTime": 717
  },
  "c-lastlight": {
    "tier": "hard",
    "win": {
      "grunts": 0,
      "army": 0,
      "commander": 1
    },
    "winTime": 291
  },
  "c-reveille": {
    "tier": "easy",
    "win": {
      "grunts": 1,
      "army": 1,
      "commander": 1
    },
    "winTime": 85
  },
  "c-kingpin": {
    "tier": "medium",
    "win": {
      "grunts": 0.4166666666666667,
      "army": 1,
      "commander": 1
    },
    "winTime": 408
  }
}
