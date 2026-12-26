// SAFFRON & VIOLET's grounds. Every ground keeps the slot name the engine knows (desert, alpine, swamp, urban); in this
// game they are farmland, mountains, deep forest and castle town. The farmland and the deep forest are made: the other
// two are still the army men game's own, waiting for their chapters. Tune them in the terrain lab (/terrain/). Looks only.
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
    name: 'Farmland',
    snowfall: false,
    ground: {
      base: '#93a552',
      patches: 70, patchSize: 200, patchLightShare: 0.5,
      patchLight: '#c9c86a4d', patchDark: '#5f7a3a40',
      marks: 'reed', markCount: 1500, markLength: 3, markSpread: 5, markCurl: 1.5, markWidth: 1.1,
      markColor: '#4a6a2a59',
      specks: 7000, speckDark: '#42602840', speckLight: '#e6dc8a59',
    },
    rocks: { color: '#8f8c7e', cap: true, capColor: '#7f9a4a99' },
    scrub: { style: 'bush', shadow: '#22301a40', dark: '#3d6428e6', light: '#7fa044bf', reeds: false, reedColor: '#4f7a2fcc' },
    ramparts: 'timber',
    buildings: {
      openWall: '#cdb98c', openFloor: '#a98a5c',
      solid: 'roof', yardWall: '#cdb98c', yardFloor: '#b89a6a',
      roofs: ['#b8923f', '#a8803a', '#8f5a3c', '#c09a4a'],
    },
    camp: { tape: '#a86a1499', label: '#7a4a10cc', trucks: false },
    wash: { outer: '#7a8a4647', inner: '#a8ac6259' },
    water: { edge: '#5a6a3699', body: '#4f8390', ripple: '#cfe6e080' },
    marsh: { fill: '#4c6a368c', pools: '#40605aa6', reeds: '#3c5c22bf' },
    paved: { fill: '#a7a08c' },
    ravine: { rim: '#6a6a3c73', wall: '#7a6a48', floor: '#544a32', stream: '#96b4b48c' },
    road: {
      style: 'dirt', edge: '#8a7a4659', surface: '#b89a64cc', mark: '#7a603c59',
      trackEdge: '#a08a5440', trackSurface: '#b09a6480',
    },
    cliff: { lip: '#a8b066', ledge: '#94895e', face: '#7a6a4a', crack: '#443a24', shadow: '#2e301852', boulder: '#8d8568', touch: 'moss' },
    crossing: { ford: '#9a9a78e6', fordStones: '#6e6c58e6', deck: '#8a6a42', planks: '#4a3620b3', rails: '#5f4628' },
    wire: { posts: '#6a4c2c', wire: '#4a3a24' },
    traps: { steel: '#5a4a3a', shine: '#b0a080bf' },
    light: {
      noon: {
        ramp: ['#7f9a48', '#93a950', '#a8b85c', '#bfc870'], edge: '#5f7a3a', lit: '#e0e08e',
        shadow: '#24403ea3', shadowLength: 0.55, warm: '#fff0b033', cool: '#2c5a4a33',
        unseen: '#1c34307c', tint: '#fff6dc', road: '#d8bf88cc', water: '#4a8fa0', men: 1,
      },
      sunset: {
        ramp: ['#73833a', '#8b9340', '#a5a34a', '#c0b45a'], edge: '#566a30', lit: '#ecd57a',
        shadow: '#22291e9e', shadowLength: 1, warm: '#ffd06a45', cool: '#22304a4d',
        unseen: '#141e268e', tint: '#ffe9bd', road: '#d9b777cc', water: '#4f7f8a', men: 1.05,
      },
      dusk: {
        ramp: ['#5f6a48', '#74784e', '#8d8856', '#a89a62'], edge: '#48523c', lit: '#d8b87c',
        shadow: '#1e2035a7', shadowLength: 1.15, warm: '#ffb7793b', cool: '#241c405c',
        unseen: '#15142b90', tint: '#f1d6c2', road: '#c79f72c3', water: '#4a6a86', men: 1.14,
      },
      night: {
        ramp: ['#33504e', '#3f6058', '#4f7264', '#648674'], edge: '#263e44', lit: '#9cc0b8',
        shadow: '#0c1626a8', shadowLength: 1, warm: '#b6d2f02d', cool: '#0a122858',
        unseen: '#070f1e9c', tint: '#9fb8d0', road: '#7f907fbb', water: '#2e5c7f', men: 1.27,
      },
    },
  },
  alpine: {
    name: 'Mountains',
    snowfall: true,
    ground: {
      base: '#e9eef2',
      patches: 70, patchSize: 200, patchLightShare: 0.55,
      patchLight: '#ffffff99', patchDark: '#aabacc47',
      marks: 'curve', markCount: 420, markLength: 14, markSpread: 26, markCurl: 4, markWidth: 1.4,
      markColor: '#a0b2c640',
      specks: 7000, speckDark: '#96a8be40', speckLight: '#ffffffcc',
    },
    rocks: { color: '#8d9196', cap: true, capColor: '#fafcffd9' },
    scrub: { style: 'pine', shadow: '#283c4633', dark: '#224030e6', light: '#f0f6fabf', reeds: false, reedColor: '#465428cc' },
    ramparts: 'timber',
    walls: 'stone',
    buildings: {
      openWall: '#7a6550', openFloor: '#c9c2b6',
      solid: 'yard', yardWall: '#7a6550', yardFloor: '#f1f4f7',
      roofs: ['#8c5a44', '#6f6a66', '#9a6a4c', '#5f6670'],
    },
    camp: { tape: '#4652648c', label: '#3c485abf', trucks: false },
    wash: { outer: '#aabacc4d', inner: '#e6eef480' },
    water: { edge: '#788ca080', body: '#8fb4c8', ripple: '#dceef88c' },
    marsh: { fill: '#aabec899', pools: '#c8e2f0b3', reeds: '#78826e99' },
    paved: { fill: '#c8ccd2cc' },
    ravine: { rim: '#78849673', wall: '#5d6470', floor: '#40464f', stream: '#aacde1cc' },
    road: {
      style: 'packed', edge: '#968c7e8c', surface: '#b0a492b3', mark: '#6e625480',
      trackEdge: '#b0bac68c', trackSurface: '#c8d0d899',
    },
    cliff: { lip: '#f4f8fb', ledge: '#a9b1bb', face: '#6c7480', crack: '#3a4048', shadow: '#323e5052', boulder: '#8f98a3', touch: 'snow' },
    crossing: { ford: '#dcecf6f2', fordStones: '#8ca0b4cc', deck: '#7a5e3e', planks: '#3c2c1cb3', rails: '#5a4430' },
    wire: { posts: '#4e3e2c', wire: '#3a3c40' },
    traps: { steel: '#3c3f44', shine: '#ebf0f5d9' },
    light: {
      noon: {
        ramp: ['#afcade', '#c9dcea', '#e1ecf2', '#f5f5f4'], edge: '#90b2cc', lit: '#ffffff',
        shadow: '#31649090', shadowLength: 0.55, warm: '#ffeac628', cool: '#496caa34',
        unseen: '#284d7577', tint: '#f9f5f1', road: '#c6bbb2d9', water: '#6db0d3', men: 1,
      },
      sunset: {
        ramp: ['#a8bfd7', '#c2d3e3', '#dce5ed', '#f1efe9'], edge: '#8aa6c3', lit: '#fffcf5',
        shadow: '#294c7888', shadowLength: 1.05, warm: '#ffdaa336', cool: '#2d4b8745',
        unseen: '#1f396382', tint: '#fcf0e4', road: '#b5a8a0d9', water: '#78abcf', men: 1.05,
      },
      dusk: {
        ramp: ['#929fc4', '#afb4d2', '#cec9dc', '#eadadd'], edge: '#7789b0', lit: '#ffefea',
        shadow: '#283f7192', shadowLength: 1.15, warm: '#ffc69c36', cool: '#293d7d4e',
        unseen: '#1e305f87', tint: '#efdfe5', road: '#b29da2d4', water: '#7297c8', men: 1.14,
      },
      night: {
        ramp: ['#7f99b8', '#97adc6', '#afc2d5', '#c7d3de'], edge: '#6884a3', lit: '#eaf3fa',
        shadow: '#1f3c6396', shadowLength: 1, warm: '#e5dbcc2e', cool: '#2138684b',
        unseen: '#182d518e', tint: '#d3d7e2', road: '#a8a6aad0', water: '#5b91be', men: 1.27,
      },
    },
  },
  swamp: {
    name: 'Deep forest',
    snowfall: false,
    ground: {
      base: '#6c7a48',
      patches: 70, patchSize: 200, patchLightShare: 0.5,
      patchLight: '#94a45a4d', patchDark: '#2f42265c',
      marks: 'reed', markCount: 520, markLength: 4, markSpread: 6, markCurl: 1.5, markWidth: 1.2,
      markColor: '#505a324d',
      specks: 9000, speckDark: '#3c462840', speckLight: '#c8c89638',
    },
    rocks: { color: '#7d7a62', cap: false, capColor: '#546834d9' },
    scrub: { style: 'bush', shadow: '#46401e2e', dark: '#26401fe6', light: '#5d7f3ab3', reeds: true, reedColor: '#465428cc' },
    ramparts: 'timber',
    buildings: {
      openWall: '#7c6a4c', openFloor: '#8a7d5e',
      solid: 'roof', yardWall: '#b8976a', yardFloor: '#c9a97a',
      roofs: ['#6e5d42', '#6e5d42', '#6e5d42', '#6e5d42'],
    },
    camp: { tape: '#7860328c', label: '#6e582eb3', trucks: false },
    wash: { outer: '#a0825647', inner: '#c4aa7859' },
    water: { edge: '#4640288c', body: '#4e6260', ripple: '#aabeb459' },
    marsh: { fill: '#4c5a368c', pools: '#405452a6', reeds: '#3c4c22bf' },
    paved: { fill: '#a7a297' },
    ravine: { rim: '#3c382473', wall: '#5a5640', floor: '#3e3b2a', stream: '#78968c99' },
    road: {
      style: 'dirt', edge: '#4a3a2273', surface: '#8c7048', mark: '#5a442c80',
      trackEdge: '#aa8c5e40', trackSurface: '#aa8c5e66',
    },
    cliff: { lip: '#a8a07a', ledge: '#857f62', face: '#5c5842', crack: '#2f2c1c', shadow: '#1e221459', boulder: '#76715a', touch: 'moss' },
    crossing: { ford: '#96a082e6', fordStones: '#6e6854e6', deck: '#7a5e3e', planks: '#3c2c1cb3', rails: '#5a4430' },
    wire: { posts: '#5d4630', wire: '#38362f' },
    traps: { steel: '#45464a', shine: '#aaacaabf' },
    light: {
      noon: {
        ramp: ['#5d7f58', '#759564', '#91aa71', '#afbe82'], edge: '#47684a', lit: '#dddca2',
        shadow: '#14434897', shadowLength: 0.55, warm: '#ffe1a828', cool: '#1849573b',
        unseen: '#0f333e7c', tint: '#f1f3db', road: '#dcc590cc', water: '#3b7d7f', men: 1,
      },
      sunset: {
        ramp: ['#4d6546', '#627850', '#7b8c5a', '#979f68'], edge: '#394f3b', lit: '#cac284',
        shadow: '#122c3298', shadowLength: 1, warm: '#ffc57d38', cool: '#0d2a3956',
        unseen: '#0c212c8c', tint: '#f0e4c2', road: '#caad79cc', water: '#366b6f', men: 1.05,
      },
      dusk: {
        ramp: ['#485e50', '#5d705e', '#7a846b', '#9c9877'], edge: '#354a43', lit: '#d3be90',
        shadow: '#1127339a', shadowLength: 1.15, warm: '#ffbb7d36', cool: '#0f233f58',
        unseen: '#0c1d2c8e', tint: '#e2d4c9', road: '#c5a684c7', water: '#3a6378', men: 1.14,
      },
      night: {
        ramp: ['#3e5944', '#4f6a50', '#63805e', '#7b956e'], edge: '#2d4538', lit: '#b5c89b',
        shadow: '#0e262ba3', shadowLength: 1, warm: '#dad7a72e', cool: '#0b222e52',
        unseen: '#0a1e2793', tint: '#c7d4c5', road: '#aba885c3', water: '#2c606a', men: 1.27,
      },
    },
  },
  urban: {
    name: 'Town',
    snowfall: false,
    ground: {
      base: '#b3ab95',
      patches: 70, patchSize: 200, patchLightShare: 0.5,
      patchLight: '#dcd4be59', patchDark: '#786e5a40',
      marks: 'curve', markCount: 520, markLength: 8, markSpread: 18, markCurl: 3, markWidth: 1.2,
      markColor: '#6e645433',
      specks: 9000, speckDark: '#5a544638', speckLight: '#f0ebdc4d',
    },
    rocks: { color: '#8f8b84', cap: false, capColor: '#fafcffd9' },
    scrub: { style: 'bush', shadow: '#46401e2e', dark: '#546238d1', light: '#808c5499', reeds: false, reedColor: '#465428cc' },
    ramparts: 'timber',
    walls: 'stone',
    buildings: {
      openWall: '#5b4330', openFloor: '#b08a5c',
      solid: 'roof', yardWall: '#b8976a', yardFloor: '#c9a97a',
      roofs: ['#a4553a', '#b8683f', '#8d4a38', '#c08a4e'],
    },
    camp: { tape: '#7860328c', label: '#6e582eb3', trucks: false },
    wash: { outer: '#a0825647', inner: '#c4aa7859' },
    water: { edge: '#6e604680', body: '#55727a', ripple: '#bed7dc66' },
    marsh: { fill: '#4c5a368c', pools: '#405452a6', reeds: '#3c4c22bf' },
    paved: { fill: '#a7a297' },
    ravine: { rim: '#5a564e73', wall: '#6a665c', floor: '#47443d', stream: '#96aaaf99' },
    road: {
      style: 'cobbles', edge: '#6b5f50', surface: '#a89a84', mark: '#5c5144',
      trackEdge: '#aa8c5e40', trackSurface: '#aa8c5e66',
    },
    cliff: { lip: '#cfc9bb', ledge: '#9b958a', face: '#6e695f', crack: '#3a3732', shadow: '#1e1e1e52', boulder: '#8b857a', touch: 'brick' },
    crossing: { ford: '#96a082e6', fordStones: '#6e6854e6', deck: '#8d8a84', planks: '#3c3c3c66', rails: '#6b6964' },
    wire: { posts: '#5d4630', wire: '#38362f' },
    traps: { steel: '#45464a', shine: '#aaacaabf' },
    light: {
      noon: {
        ramp: ['#a89c70', '#bbae80', '#ccbf92', '#dccfa6'], edge: '#867a55', lit: '#f5e6d3',
        shadow: '#244a589a', shadowLength: 0.6, warm: '#ffdfb828', cool: '#7244553b',
        unseen: '#21364977', tint: '#ffeddd', road: '#b3a48c', water: '#4b8798', men: 1,
      },
      sunset: {
        ramp: ['#927b54', '#a78e62', '#bca273', '#cfb688'], edge: '#705d40', lit: '#e2cbb0',
        shadow: '#1f263498', shadowLength: 1.05, warm: '#ffbc8838', cool: '#30204254',
        unseen: '#1d1a2d87', tint: '#ffe1c7', road: '#a08d78', water: '#4d7482', men: 1.05,
      },
      dusk: {
        ramp: ['#83695a', '#9a7c67', '#b19077', '#c9a789'], edge: '#665046', lit: '#eac5b2',
        shadow: '#1b2336a0', shadowLength: 1.15, warm: '#ffb18b35', cool: '#271e4759',
        unseen: '#1918308a', tint: '#f0d0cd', road: '#93806f', water: '#496584', men: 1.14,
      },
      night: {
        ramp: ['#424f6a', '#52607c', '#657590', '#7b8aa4'], edge: '#2f3951', lit: '#afc3d8',
        shadow: '#0e1323a8', shadowLength: 1, warm: '#b5cdf02b', cool: '#0c122858',
        unseen: '#090e209c', tint: '#a1b1d3', road: '#66708a', water: '#2e4e72', men: 1.27,
      },
    },
  },
}

/** A biome's look; an unknown id falls back to the desert. */
export const biomeLook = (id: string): BiomeLook => (BIOMES as Record<string, BiomeLook>)[id] ?? BIOMES.desert
/** A fresh copy of the looks as they are in this file (the lab starts from it). */
export const biomeDefaults = (): typeof BIOMES => JSON.parse(JSON.stringify(BIOMES))
