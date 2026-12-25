// Written by `npm run balance`: the difficulty tier the bots measured for each mission
// (see src/sim/difficulty.ts). The campaign lab and the map lab show it next to the tier
// each mission is meant to be. Don't edit by hand: run the balance report again.
import type { Measured } from '../../data/measured'

export const MEASURED_ON = '2026-12-25'
export const MEASURED: Record<string, Measured> = {
  "c-landfall": {
    "tier": "easy",
    "win": {
      "relaxed": 0.9166666666666666,
      "steady": 1,
      "commander": 1
    },
    "winTime": 533
  },
  "c-meteor": {
    "tier": "medium",
    "win": {
      "relaxed": 0.5,
      "steady": 1,
      "commander": 1
    },
    "winTime": 512
  },
  "c-breaker": {
    "tier": "medium",
    "win": {
      "relaxed": 0.5833333333333334,
      "steady": 0.9166666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 399
  },
  "c-nightwatch": {
    "tier": "easy",
    "win": {
      "relaxed": 0.8333333333333334,
      "steady": 1,
      "commander": 1
    },
    "winTime": 420
  },
  "c-thinice": {
    "tier": "easy",
    "win": {
      "relaxed": 0.9166666666666666,
      "steady": 0.75,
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
    "tier": "medium",
    "win": {
      "relaxed": 0.5,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 308
  },
  "c-longline": {
    "tier": "easy",
    "win": {
      "relaxed": 0.9166666666666666,
      "steady": 1,
      "commander": 1
    },
    "winTime": 420
  },
  "c-decoy": {
    "tier": "medium",
    "win": {
      "relaxed": 0.5,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 244
  },
  "c-lifeline": {
    "tier": "easy",
    "win": {
      "relaxed": 0.8333333333333334,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 382
  },
  "c-keystone": {
    "tier": "easy",
    "win": {
      "relaxed": 0.9166666666666666,
      "steady": 0.6666666666666666,
      "commander": 1
    },
    "winTime": 443
  },
  "c-doorstep": {
    "tier": "medium",
    "win": {
      "relaxed": 0.5833333333333334,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 465
  },
  "c-blackout": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 0.9166666666666666,
      "commander": 0.9166666666666666
    },
    "winTime": 428
  },
  "c-exodus": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 0.9166666666666666,
      "commander": 1
    },
    "winTime": 365
  },
  "c-daybreak": {
    "tier": "hard",
    "win": {
      "relaxed": 0,
      "steady": 0.5833333333333334,
      "commander": 0.9166666666666666
    },
    "winTime": 276
  }
}
