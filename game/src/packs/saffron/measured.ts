// Written by `npm run balance`: the difficulty tier the bots measured for each mission
// (see src/sim/difficulty.ts). The campaign lab and the map lab show it next to the tier
// each mission is meant to be. Don't edit by hand: run the balance report again.
import type { Measured } from '../../data/measured'

export const MEASURED_ON = '2026-12-26'
export const MEASURED: Record<string, Measured> = {
  "c-millbrook": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 806
  },
  "c-thornwick": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 730
  },
  "c-barleyrun": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 621
  },
  "c-harrow": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 420
  },
  "c-hollowoak": {
    "tier": "easy",
    "win": {
      "relaxed": 0.9166666666666666,
      "steady": 1,
      "commander": 0.9166666666666666
    },
    "winTime": 676
  },
  "c-lantern": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 562
  },
  "c-bowyer": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 464
  },
  "c-wolfpit": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 665
  },
  "c-goatstair": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 536
  },
  "c-twobridges": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 480
  },
  "c-beacons": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 496
  },
  "c-eaglesgate": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 0.9166666666666666
    },
    "winTime": 533
  },
  "c-threegates": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 414
  },
  "c-marketcross": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 396
  },
  "c-longnight": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 300
  },
  "c-crownkeep": {
    "tier": "easy",
    "win": {
      "relaxed": 1,
      "steady": 1,
      "commander": 1
    },
    "winTime": 508
  }
}
