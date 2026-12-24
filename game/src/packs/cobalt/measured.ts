// Written by `npm run balance`: the difficulty tier the bots measured for each mission
// (see src/sim/difficulty.ts). The campaign lab and the map lab show it next to the tier
// each mission is meant to be. Don't edit by hand: run the balance report again.
import type { Measured } from '../../data/measured'

export const MEASURED_ON = '2026-12-24'
export const MEASURED: Record<string, Measured> = {
  "c-landfall": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 446
  },
  "c-meteor": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 547
  },
  "c-breaker": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 390
  },
  "c-nightwatch": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 420
  },
  "c-thinice": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 420
  },
  "c-overlook": {
    "tier": "medium",
    "win": {
      "relaxed": 0.4166666666666667,
      "steady": 0.8333333333333334,
      "commander": 1
    },
    "winTime": 375
  },
  "c-pipeline": {
    "tier": "medium",
    "win": {
      "relaxed": 0.5,
      "steady": 0.8333333333333334,
      "commander": 1
    },
    "winTime": 352
  },
  "c-whiteout": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 304
  },
  "c-longline": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 420
  },
  "c-decoy": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 336
  },
  "c-lifeline": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 353
  },
  "c-keystone": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 422
  },
  "c-doorstep": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 430
  },
  "c-blackout": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 372
  },
  "c-exodus": {
    "tier": "easy",
    "win": {
      "relaxed": 0.9166666666666666,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 367
  },
  "c-daybreak": {
    "tier": "easy",
    "win": {
      "relaxed": 0.8333333333333334,
      "steady": 1,
      "commander": 1
    },
    "winTime": 394
  }
}
