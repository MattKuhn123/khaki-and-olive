// How each kind of ground looks: the colours and touches the terrain painter (src/render/terrain.ts)
// uses for the sand, snow, mud or town dirt, and for every map piece drawn on it. Tune it in the
// terrain lab (/terrain/) and press Send to game. Nothing here changes how a battle plays.
// Colours are #rrggbb, or #rrggbbaa when see-through (the last two digits: 00 = clear, ff = solid).

/** Ways a few pieces can be drawn. */
export type MarkStyle = 'curve' | 'reed' | 'none'   // little strokes across the ground: wind ripples, grass stalks, or none
export type ScrubStyle = 'bush' | 'pine'            // round bushes, or star-shaped pine clumps
export type RoofStyle = 'roof' | 'yard'             // solid houses: tiled roofs, or walls round a flat yard (adobe, cabins)
export type RoadStyle = 'dirt' | 'street' | 'packed' | 'causeway' | 'cobbles' // plain dirt, tarmac with a centre line, packed snow with a dashed middle, raised causeway with a rut, rows of set stones
export type CliffTouch = 'sand' | 'snow' | 'moss' | 'brick' | 'none' // the extra on a cliff: drifted sand at the foot, snow on the lip, hanging moss, broken brick

/** When a mission is fought: looks only. Picked per map in the map lab. */
export type TimeOfDay = 'noon' | 'sunset' | 'dusk' | 'night'
export const TIMES: Record<TimeOfDay, string> = { noon: 'Noon', sunset: 'Sunset', dusk: 'Dusk', night: 'Night' }
/** A map that doesn't say when it's fought. */
export const DEFAULT_TIME: TimeOfDay = 'sunset'
/** The light of one time of day on one kind of ground (src/render/light.ts paints it). */
export interface LightLook {
  /** the bare ground, low to high */
  ramp: string[]
  /** the rims where one band meets the next: away from the sun, and toward it */
  edge: string; lit: string
  shadow: string
  /** how long shadows are (1 = a low sun) */
  shadowLength: number
  /** light over the map's top left corner, and shade over its bottom right */
  warm: string; cool: string
  /** ground none of your men can see */
  unseen: string
  /** what this light does to every other colour (white = nothing) */
  tint: string
  road: string; water: string
  /** how much brighter the men are drawn, so both sides stand out from dark ground (1 = as they are) */
  men: number
}

/** Everything the painter needs to draw one kind of ground. */
export interface BiomeLook {
  name: string
  /** Snow drifting down over the map (looks only). */
  snowfall: boolean
  ground: {
    base: string
    patches: number; patchSize: number; patchLightShare: number; patchLight: string; patchDark: string
    marks: MarkStyle; markCount: number; markLength: number; markSpread: number; markCurl: number; markWidth: number; markColor: string
    specks: number; speckDark: string; speckLight: string
  }
  rocks: { color: string; cap: boolean; capColor: string }
  scrub: { style: ScrubStyle; shadow: string; dark: string; light: string; reeds: boolean; reedColor: string }
  /** what low cover is built of (left out: sandbags) */
  ramparts?: 'timber'
  /** what a fort's walls and towers are built of (left out: logs) */
  walls?: 'stone'
  buildings: { openWall: string; openFloor: string; solid: RoofStyle; yardWall: string; yardFloor: string; roofs: string[] }
  camp: { tape: string; label: string; trucks: boolean }
  wash: { outer: string; inner: string }
  water: { edge: string; body: string; ripple: string }
  marsh: { fill: string; pools: string; reeds: string }
  paved: { fill: string }
  ravine: { rim: string; wall: string; floor: string; stream: string }
  road: { style: RoadStyle; edge: string; surface: string; mark: string; trackEdge: string; trackSurface: string }
  cliff: { lip: string; ledge: string; face: string; crack: string; shadow: string; boulder: string; touch: CliffTouch }
  crossing: { ford: string; fordStones: string; deck: string; planks: string; rails: string }
  wire: { posts: string; wire: string }
  traps: { steel: string; shine: string }
  /** The same ground at each time of day. With Lighting off (Settings), only the colours above are used. */
  light: Record<TimeOfDay, LightLook>
}

export const BIOMES: Record<'desert' | 'alpine' | 'swamp' | 'urban', BiomeLook> = {
  desert: {
    name: 'Red desert',
    snowfall: false,
    ground: {
      base: '#b9603f',
      patches: 70, patchSize: 200, patchLightShare: 0.5,
      patchLight: '#dd8a5c4d', patchDark: '#7a2f2a3d',
      marks: 'curve', markCount: 560, markLength: 13, markSpread: 26, markCurl: 4, markWidth: 1.3,
      markColor: '#6a28243a',
      specks: 9000, speckDark: '#5a221f45', speckLight: '#ffb48852',
    },
    rocks: { color: '#7d3d30', cap: false, capColor: '#fafcffd9' },
    scrub: { style: 'bush', shadow: '#3a141a3d', dark: '#3f5a63d1', light: '#7fa9a6a6', reeds: false, reedColor: '#3f5a63cc' },
    buildings: {
      openWall: '#8b98a3', openFloor: '#6c7883',
      solid: 'yard', yardWall: '#a3afb8', yardFloor: '#75828d',
      roofs: ['#a3afb8', '#7f8d99', '#8fa0ad', '#6f7c88'],
    },
    camp: { tape: '#7ff0ffa6', label: '#c9f6ffcc', trucks: false },
    wash: { outer: '#7a2f2a47', inner: '#d1835a59' },
    water: { edge: '#4a2a3a80', body: '#3f6f78', ripple: '#a9ecf066' },
    marsh: { fill: '#5b3a3f8c', pools: '#3c5a66a6', reeds: '#4a3a44bf' },
    paved: { fill: '#8f979f' },
    ravine: { rim: '#5a221f73', wall: '#6a3028', floor: '#3c1a1e', stream: '#7fb9c08c' },
    road: {
      style: 'dirt', edge: '#7a352b4d', surface: '#d88a5f80', mark: '#6a282440',
      trackEdge: '#7a352b40', trackSurface: '#d88a5f66',
    },
    cliff: { lip: '#e09a6d', ledge: '#a2523a', face: '#6f3029', crack: '#38141a', shadow: '#2e0f1a5c', boulder: '#8f4a37', touch: 'sand' },
    crossing: { ford: '#8a7f7ae6', fordStones: '#5c4a4ae6', deck: '#7f8d99', planks: '#3a4650b3', rails: '#4a5661' },
    wire: { posts: '#4a5661', wire: '#2a3038' },
    traps: { steel: '#3d444c', shine: '#aebcc6bf' },
    light: {
      noon: {
        ramp: ['#ad5a3c', '#bf6b48', '#d07f58', '#df976d'], edge: '#8c4431', lit: '#f3bd93',
        shadow: '#3a2036a7', shadowLength: 0.55, warm: '#ffd7a82e', cool: '#6a2a4a3b',
        unseen: '#2a1a337c', tint: '#ffe8dc', road: '#e0a07acc', water: '#4a8a94', men: 1,
      },
      sunset: {
        ramp: ['#94452f', '#a8553a', '#bc6846', '#cd7f57'], edge: '#712f28', lit: '#eda878',
        shadow: '#30122a9e', shadowLength: 1, warm: '#ffb0703f', cool: '#33123a54',
        unseen: '#23102c8e', tint: '#ffdcc8', road: '#d08a62cc', water: '#46707f', men: 1.08,
      },
      dusk: {
        ramp: ['#743a40', '#88484b', '#9d5a57', '#b27065'], edge: '#582b38', lit: '#d99a88',
        shadow: '#22143aa7', shadowLength: 1.15, warm: '#ff8f783b', cool: '#1c123c5c',
        unseen: '#180f2e90', tint: '#efc4c8', road: '#bd7f73c3', water: '#435f88', men: 1.18,
      },
      night: {
        ramp: ['#3e3352', '#4c4063', '#5d5076', '#72638a'], edge: '#2b2340', lit: '#a99cc6',
        shadow: '#0c0a22a8', shadowLength: 1, warm: '#a8b4f02d', cool: '#0a0a2458',
        unseen: '#0a08209c', tint: '#aaa6d8', road: '#7f729abb', water: '#2f4f80', men: 1.32,
      },
    },
  },
  alpine: {
    name: 'Ice fields',
    snowfall: true,
    ground: {
      base: '#cfe6f2',
      patches: 70, patchSize: 200, patchLightShare: 0.55,
      patchLight: '#ffffff99', patchDark: '#aabacc47',
      marks: 'curve', markCount: 420, markLength: 14, markSpread: 26, markCurl: 7, markWidth: 1.4,
      markColor: '#5fa0c84d',
      specks: 7000, speckDark: '#96a8be40', speckLight: '#ffffffcc',
    },
    rocks: { color: '#6f8aa6', cap: true, capColor: '#f2fdffd9' },
    scrub: { style: 'pine', shadow: '#1f3a6a3d', dark: '#4d93c6e6', light: '#e9fdffd9', reeds: false, reedColor: '#465428cc' },
    buildings: {
      openWall: '#8296aa', openFloor: '#5d6f84',
      solid: 'yard', yardWall: '#93a6b8', yardFloor: '#5f7388',
      roofs: ['#93a6b8', '#7a8da2', '#8a9fb4', '#6a7d92'],
    },
    camp: { tape: '#1f6fd0b3', label: '#174a8fcc', trucks: false },
    wash: { outer: '#aabacc4d', inner: '#e6eef480' },
    water: { edge: '#4a80a880', body: '#3fa9cf', ripple: '#d8faff8c' },
    marsh: { fill: '#8fc4dcb3', pools: '#4fb6dcb3', reeds: '#e2f8ff99' },
    paved: { fill: '#8d9dafd9' },
    ravine: { rim: '#4f86b473', wall: '#3a6c9c', floor: '#14305c', stream: '#5fe0ffcc' },
    road: {
      style: 'packed', edge: '#968c7e8c', surface: '#b0a492b3', mark: '#6e625480',
      trackEdge: '#b0bac68c', trackSurface: '#c8d0d899',
    },
    cliff: { lip: '#f0fcff', ledge: '#8fbcd8', face: '#4c7ca8', crack: '#1c3c68', shadow: '#1a345c5c', boulder: '#7ba6c4', touch: 'snow' },
    crossing: { ford: '#dcecf6f2', fordStones: '#8ca0b4cc', deck: '#7f8d99', planks: '#3a4650b3', rails: '#4a5661' },
    wire: { posts: '#4a5661', wire: '#2a3038' },
    traps: { steel: '#3c3f44', shine: '#ebf0f5d9' },
    light: {
      noon: {
        ramp: ['#8fbfdc', '#b0d8ea', '#d0ecf5', '#f0fbfd'], edge: '#6fa3c8', lit: '#ffffff',
        shadow: '#1f5a8a92', shadowLength: 0.55, warm: '#e8fbff28', cool: '#3a5cb034',
        unseen: '#1c3f6e77', tint: '#f0faff', road: '#a9c4d4d9', water: '#35b4d8', men: 1,
      },
      sunset: {
        ramp: ['#8fa8d6', '#b3c2e6', '#d6d8f0', '#f6e6ea'], edge: '#7088c0', lit: '#fff2ec',
        shadow: '#26407e8c', shadowLength: 1.05, warm: '#ffc0a836', cool: '#2a3a8c48',
        unseen: '#182c6482', tint: '#fbe9ee', road: '#a99fbad9', water: '#4aa6d6', men: 1.05,
      },
      dusk: {
        ramp: ['#7686c4', '#939ed6', '#b6b4e2', '#dcc8e8'], edge: '#5a68aa', lit: '#f6e2ff',
        shadow: '#1c2a6c96', shadowLength: 1.15, warm: '#ff9ed636', cool: '#1c2a7c52',
        unseen: '#141f5487', tint: '#e2d6f4', road: '#8f86b8d4', water: '#4890d2', men: 1.14,
      },
      night: {
        ramp: ['#40629a', '#5680b2', '#74a0c6', '#9ac4d8'], edge: '#2c4a80', lit: '#c8fff2',
        shadow: '#0c1f509a', shadowLength: 1, warm: '#7dffd22e', cool: '#0c1a5852',
        unseen: '#0a16449a', tint: '#bcd2ee', road: '#6f8fb0d0', water: '#2f86b8', men: 1.27,
      },
    },
  },
  swamp: {
    name: 'Glowing jungle',
    snowfall: false,
    ground: {
      base: '#3e7a74',
      patches: 70, patchSize: 200, patchLightShare: 0.5,
      patchLight: '#5fc4a859', patchDark: '#2a1a5a4d',
      marks: 'reed', markCount: 520, markLength: 4, markSpread: 6, markCurl: 1.5, markWidth: 1.2,
      markColor: '#6affd84d',
      specks: 9000, speckDark: '#1a184440', speckLight: '#8affe04d',
    },
    rocks: { color: '#54607c', cap: true, capColor: '#2fae9cd9' },
    scrub: { style: 'bush', shadow: '#0c0a3047', dark: '#6b2f8fdb', light: '#ff8adfb8', reeds: true, reedColor: '#5affdccc' },
    buildings: {
      openWall: '#8b98a3', openFloor: '#56646e',
      solid: 'yard', yardWall: '#8d9aa6', yardFloor: '#5a6872',
      roofs: ['#8d9aa6', '#74828e', '#82909c', '#65737f'],
    },
    camp: { tape: '#7ff0ffa6', label: '#c9f6ffcc', trucks: false },
    wash: { outer: '#a0825647', inner: '#c4aa7859' },
    water: { edge: '#0c2c4c8c', body: '#17a8aa', ripple: '#a8fff08c' },
    marsh: { fill: '#1f5a6e99', pools: '#2ce8caa6', reeds: '#c86aff99' },
    paved: { fill: '#77858f' },
    ravine: { rim: '#16204473', wall: '#3a3a64', floor: '#120e30', stream: '#2ef0d0a6' },
    road: {
      style: 'dirt', edge: '#1c1a4a59', surface: '#a69ab899', mark: '#2a245a40',
      trackEdge: '#1c1a4a40', trackSurface: '#a69ab866',
    },
    cliff: { lip: '#6fb8a4', ledge: '#4c6480', face: '#34385c', crack: '#14122e', shadow: '#0c0a305c', boulder: '#566284', touch: 'moss' },
    crossing: { ford: '#96a082e6', fordStones: '#6e6854e6', deck: '#7f8d99', planks: '#3a4650b3', rails: '#4a5661' },
    wire: { posts: '#4a5661', wire: '#1c2030' },
    traps: { steel: '#45464a', shine: '#aaacaabf' },
    light: {
      noon: {
        ramp: ['#2f6a6a', '#3e8078', '#549884', '#74b294'], edge: '#1f5052', lit: '#b4ecc4',
        shadow: '#0a2c4c9c', shadowLength: 0.55, warm: '#d8ffe028', cool: '#3a1a663b',
        unseen: '#0a24407c', tint: '#e4f6ee', road: '#a89cb4cc', water: '#16b8b4', men: 1.08,
      },
      sunset: {
        ramp: ['#3a4a68', '#48607a', '#5c7886', '#7c9690'], edge: '#28344e', lit: '#ffc4c0',
        shadow: '#120f3a9c', shadowLength: 1, warm: '#ff8fb438', cool: '#1c0f4656',
        unseen: '#110e368c', tint: '#f0dce6', road: '#a084a8cc', water: '#1aa4b4', men: 1.12,
      },
      dusk: {
        ramp: ['#38335e', '#464874', '#585f86', '#767c98'], edge: '#262248', lit: '#e8a8e4',
        shadow: '#0c0a309e', shadowLength: 1.15, warm: '#ff7ad036', cool: '#120a4058',
        unseen: '#0c08308e', tint: '#dcc8ea', road: '#8a70a4c7', water: '#1a94b8', men: 1.2,
      },
      night: {
        ramp: ['#1e3448', '#28485a', '#355f6c', '#487c7e'], edge: '#13223a', lit: '#7dfce0',
        shadow: '#050c26a8', shadowLength: 1, warm: '#5affd62e', cool: '#0a083452',
        unseen: '#050a2497', tint: '#aecfdc', road: '#6c6496c3', water: '#12a0ac', men: 1.36,
      },
    },
  },
  urban: {
    name: 'Colony city',
    snowfall: false,
    ground: {
      base: '#9aa8b6',
      patches: 70, patchSize: 200, patchLightShare: 0.5,
      patchLight: '#cfdae459', patchDark: '#3a466040',
      marks: 'none', markCount: 520, markLength: 8, markSpread: 18, markCurl: 3, markWidth: 1.2,
      markColor: '#6e645433',
      specks: 9000, speckDark: '#2a344a38', speckLight: '#e4f4ff4d',
    },
    rocks: { color: '#76828f', cap: false, capColor: '#fafcffd9' },
    scrub: { style: 'bush', shadow: '#14183a2e', dark: '#2f7a72d1', light: '#7fe0b899', reeds: false, reedColor: '#465428cc' },
    buildings: {
      openWall: '#b4c0cc', openFloor: '#566274',
      solid: 'roof', yardWall: '#a3afb8', yardFloor: '#75828d',
      roofs: ['#8494a8', '#63738a', '#4d8aa8', '#747f96'],
    },
    camp: { tape: '#7ff0ffb3', label: '#d9f8ffcc', trucks: false },
    wash: { outer: '#a0825647', inner: '#c4aa7859' },
    water: { edge: '#28344e80', body: '#3a86a8', ripple: '#bdf0ff66' },
    marsh: { fill: '#4c5a368c', pools: '#405452a6', reeds: '#3c4c22bf' },
    paved: { fill: '#8894a4' },
    ravine: { rim: '#5a564e73', wall: '#6a665c', floor: '#47443d', stream: '#96aaaf99' },
    road: {
      style: 'street', edge: '#c4d0dc', surface: '#464e60', mark: '#7ff0ffb3',
      trackEdge: '#aa8c5e40', trackSurface: '#aa8c5e66',
    },
    cliff: { lip: '#c6d2de', ledge: '#8290a2', face: '#525e74', crack: '#20283c', shadow: '#0e122e5c', boulder: '#77859a', touch: 'none' },
    crossing: { ford: '#96a082e6', fordStones: '#6e6854e6', deck: '#8d8a84', planks: '#3c3c3c66', rails: '#6b6964' },
    wire: { posts: '#5d4630', wire: '#38362f' },
    traps: { steel: '#45464a', shine: '#aaacaabf' },
    light: {
      noon: {
        ramp: ['#7f8da0', '#93a1b2', '#a9b6c4', '#c2ccd6'], edge: '#66748a', lit: '#eaf4fb',
        shadow: '#1a2c4a9a', shadowLength: 0.6, warm: '#fff2dc24', cool: '#34407038',
        unseen: '#16243e77', tint: '#f0f4f8', road: '#565e6e', water: '#3f8fb0', men: 1.02,
      },
      sunset: {
        ramp: ['#6c6c86', '#80809a', '#9896aa', '#b8b0ba'], edge: '#54546e', lit: '#ffd2b8',
        shadow: '#16183c9a', shadowLength: 1.05, warm: '#ffa67a38', cool: '#28164854',
        unseen: '#14122f87', tint: '#fbe0d6', road: '#4a4a60', water: '#3f7ea4', men: 1.08,
      },
      dusk: {
        ramp: ['#565676', '#68688a', '#7e7c9c', '#9c96b0'], edge: '#404060', lit: '#f4b4c8',
        shadow: '#100f34a2', shadowLength: 1.15, warm: '#ff8cae35', cool: '#1c144a59',
        unseen: '#100d308a', tint: '#e6cede', road: '#3a3a54', water: '#3a6ea2', men: 1.17,
      },
      night: {
        ramp: ['#2a3350', '#364262', '#455475', '#5a6c8c'], edge: '#1c2440', lit: '#8cdcff',
        shadow: '#060a22ac', shadowLength: 1, warm: '#78d8ff2b', cool: '#080c2c58',
        unseen: '#060a229c', tint: '#a4b8dc', road: '#1c2440', water: '#266094', men: 1.32,
      },
    },
  },
}

/** A biome's look; an unknown id falls back to the desert. */
export const biomeLook = (id: string): BiomeLook => (BIOMES as Record<string, BiomeLook>)[id] ?? BIOMES.desert
/** A fresh copy of the looks as they are in this file (the lab starts from it). */
export const biomeDefaults = (): typeof BIOMES => JSON.parse(JSON.stringify(BIOMES))
