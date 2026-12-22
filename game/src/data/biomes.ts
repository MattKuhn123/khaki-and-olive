// How each kind of ground looks: the colours and touches the terrain painter (src/render/terrain.ts)
// uses for the sand, snow, mud or town dirt, and for every map piece drawn on it. Tune it in the
// terrain lab (/terrain/) and press Send to game. Nothing here changes how a battle plays.
// Colours are #rrggbb, or #rrggbbaa when see-through (the last two digits: 00 = clear, ff = solid).

/** Ways a few pieces can be drawn. */
export type MarkStyle = 'curve' | 'reed' | 'none'   // little strokes across the ground: wind ripples, grass stalks, or none
export type ScrubStyle = 'bush' | 'pine'            // round bushes, or star-shaped pine clumps
export type RoofStyle = 'roof' | 'yard'             // solid houses: tiled roofs, or walls round a flat yard (adobe, cabins)
export type RoadStyle = 'dirt' | 'street' | 'packed' | 'causeway' // plain dirt, tarmac with a centre line, packed snow with a dashed middle, raised causeway with a rut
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
    name: 'Desert',
    snowfall: false,
    ground: {
      base: '#d6bf8e',
      patches: 70, patchSize: 200, patchLightShare: 0.5,
      patchLight: '#f0deb059', patchDark: '#b0926038',
      marks: 'curve', markCount: 520, markLength: 10, markSpread: 22, markCurl: 3, markWidth: 1.2,
      markColor: '#96784e2e',
      specks: 9000, speckDark: '#78603c38', speckLight: '#faecc84d',
    },
    rocks: { color: '#9a8a6f', cap: false, capColor: '#fafcffd9' },
    scrub: { style: 'bush', shadow: '#46401e2e', dark: '#606230c7', light: '#8c8a4a99', reeds: false, reedColor: '#465428cc' },
    buildings: {
      openWall: '#b8976a', openFloor: '#cdb48a',
      solid: 'yard', yardWall: '#b8976a', yardFloor: '#c9a97a',
      roofs: ['#8c5a44', '#6f6a66', '#9a6a4c', '#5f6670'],
    },
    camp: { tape: '#7860328c', label: '#6e582eb3', trucks: true },
    wash: { outer: '#a0825647', inner: '#c4aa7859' },
    water: { edge: '#6e604680', body: '#55727a', ripple: '#bed7dc66' },
    marsh: { fill: '#4c5a368c', pools: '#405452a6', reeds: '#3c4c22bf' },
    paved: { fill: '#a7a297' },
    ravine: { rim: '#78603c73', wall: '#8a7254', floor: '#5e4c36', stream: '#96afb48c' },
    road: {
      style: 'dirt', edge: '#aa8c5e4d', surface: '#aa8c5e80', mark: '#82684240',
      trackEdge: '#aa8c5e40', trackSurface: '#aa8c5e66',
    },
    cliff: { lip: '#e2cc9e', ledge: '#b39068', face: '#8a6a48', crack: '#4a3622', shadow: '#462e1852', boulder: '#a3825c', touch: 'sand' },
    crossing: { ford: '#96a082e6', fordStones: '#6e6854e6', deck: '#7a5e3e', planks: '#3c2c1cb3', rails: '#5a4430' },
    wire: { posts: '#5d4630', wire: '#38362f' },
    traps: { steel: '#45464a', shine: '#aaacaabf' },
    light: {
      noon: {
        ramp: ['#e8a987', '#f2c3a0', '#f8dcbd', '#fdf0d8'], edge: '#d98a72', lit: '#fffaf0',
        shadow: '#1f8f94b8', shadowLength: 0.55, warm: '#fffae61a', cool: '#f0786e24',
        unseen: '#1e6e7d66', tint: '#fff2e6', road: '#fff6e6cc', water: '#3f9aa6', men: 1,
      },
      sunset: {
        ramp: ['#94592f', '#b06f39', '#c78646', '#d99c56'], edge: '#7d4527', lit: '#eab874',
        shadow: '#2c16269e', shadowLength: 1, warm: '#ffbe604d', cool: '#300e346b',
        unseen: '#26102299', tint: '#ffd2a4', road: '#e2b06ecc', water: '#5a6a72', men: 1.1,
      },
      dusk: {
        ramp: ['#4b2a5c', '#6d3565', '#93456a', '#b75a67'], edge: '#38204d', lit: '#e07f6c',
        shadow: '#160c2cb8', shadowLength: 1.15, warm: '#ff825a40', cool: '#100a4680',
        unseen: '#0c08289e', tint: '#d8a2b8', road: '#d9786ab3', water: '#4a3a72', men: 1.25,
      },
      night: {
        ramp: ['#182a46', '#203858', '#2b4a6d', '#395d80'], edge: '#101d34', lit: '#7fa6c8',
        shadow: '#040913b8', shadowLength: 1, warm: '#96bef02e', cool: '#04081866',
        unseen: '#030712a8', tint: '#7c98c8', road: '#5c7f9eb3', water: '#1c4668', men: 1.5,
      },
    },
  },
  alpine: {
    name: 'Alpine',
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
        ramp: ['#bcdcea', '#d6ecf4', '#ecf7fa', '#ffffff'], edge: '#9cc6da', lit: '#ffffff',
        shadow: '#3a86b096', shadowLength: 0.55, warm: '#fffdf01a', cool: '#78a0e624',
        unseen: '#34648a66', tint: '#f6fbff', road: '#d8cfc6d9', water: '#5fb4d8', men: 1,
      },
      sunset: {
        ramp: ['#a9bdd4', '#c3d2e2', '#dde4ea', '#f3ede0'], edge: '#8ba3c0', lit: '#fff6e2',
        shadow: '#24406e80', shadowLength: 1.05, warm: '#ffce8c42', cool: '#28428257',
        unseen: '#1a2c5685', tint: '#ffecd8', road: '#a89a92d9', water: '#7fa6cc', men: 1.1,
      },
      dusk: {
        ramp: ['#6a63a0', '#8c7ab2', '#b592bc', '#dfb0bd'], edge: '#54508c', lit: '#ffd0c4',
        shadow: '#221c589e', shadowLength: 1.15, warm: '#ff967840', cool: '#1c1a6470',
        unseen: '#16124a94', tint: '#d8bcdc', road: '#a07a98cc', water: '#6e6cb8', men: 1.25,
      },
      night: {
        ramp: ['#34507c', '#46658f', '#5d7ea6', '#7c9cbf'], edge: '#284066', lit: '#c2dcf2',
        shadow: '#081230a8', shadowLength: 1, warm: '#b4d2ff29', cool: '#060c2866',
        unseen: '#050a22a8', tint: '#8aa6d4', road: '#8492aebf', water: '#2c5c9c', men: 1.5,
      },
    },
  },
  swamp: {
    name: 'Swamp',
    snowfall: false,
    ground: {
      base: '#8d8c62',
      patches: 70, patchSize: 200, patchLightShare: 0.5,
      patchLight: '#aaa66e59', patchDark: '#4654324d',
      marks: 'reed', markCount: 520, markLength: 4, markSpread: 6, markCurl: 1.5, markWidth: 1.2,
      markColor: '#505a324d',
      specks: 9000, speckDark: '#3c462840', speckLight: '#c8c89638',
    },
    rocks: { color: '#7d7a62', cap: false, capColor: '#546834d9' },
    scrub: { style: 'bush', shadow: '#46401e2e', dark: '#3a4e28d9', light: '#6e824699', reeds: true, reedColor: '#465428cc' },
    buildings: {
      openWall: '#7c6a4c', openFloor: '#8a7d5e',
      solid: 'roof', yardWall: '#b8976a', yardFloor: '#c9a97a',
      roofs: ['#6e5d42', '#6e5d42', '#6e5d42', '#6e5d42'],
    },
    camp: { tape: '#7860328c', label: '#6e582eb3', trucks: true },
    wash: { outer: '#a0825647', inner: '#c4aa7859' },
    water: { edge: '#4640288c', body: '#4e6260', ripple: '#aabeb459' },
    marsh: { fill: '#4c5a368c', pools: '#405452a6', reeds: '#3c4c22bf' },
    paved: { fill: '#a7a297' },
    ravine: { rim: '#3c382473', wall: '#5a5640', floor: '#3e3b2a', stream: '#78968c99' },
    road: {
      style: 'causeway', edge: '#5a503473', surface: '#9b8c62', mark: '#64543880',
      trackEdge: '#aa8c5e40', trackSurface: '#aa8c5e66',
    },
    cliff: { lip: '#a8a07a', ledge: '#857f62', face: '#5c5842', crack: '#2f2c1c', shadow: '#1e221459', boulder: '#76715a', touch: 'moss' },
    crossing: { ford: '#96a082e6', fordStones: '#6e6854e6', deck: '#7a5e3e', planks: '#3c2c1cb3', rails: '#5a4430' },
    wire: { posts: '#5d4630', wire: '#38362f' },
    traps: { steel: '#45464a', shine: '#aaacaabf' },
    light: {
      noon: {
        ramp: ['#6d9a6a', '#8ab477', '#aac986', '#cadb98'], edge: '#558258', lit: '#eef0b8',
        shadow: '#14606296', shadowLength: 0.55, warm: '#fffae01a', cool: '#28788224',
        unseen: '#12485066', tint: '#f4fff0', road: '#ecd69ecc', water: '#3c8e8c', men: 1,
      },
      sunset: {
        ramp: ['#3f4f37', '#53623d', '#6b7343', '#87824d'], edge: '#2d3b2d', lit: '#b8a462',
        shadow: '#0f1c2299', shadowLength: 1, warm: '#ffaa6447', cool: '#081e2c70',
        unseen: '#08141c94', tint: '#f0d4a8', road: '#b8905ccc', water: '#2f5a5e', men: 1.1,
      },
      dusk: {
        ramp: ['#2f3a55', '#454a66', '#6a5a74', '#946e78'], edge: '#232b44', lit: '#d09a84',
        shadow: '#0c0e269e', shadowLength: 1.15, warm: '#ff8c6440', cool: '#0c0c3c75',
        unseen: '#08081e99', tint: '#c8a8bc', road: '#a87c7cbf', water: '#3a4478', men: 1.25,
      },
      night: {
        ramp: ['#142c30', '#1c3b3e', '#28504e', '#366660'], edge: '#0c1f24', lit: '#7cb4a4',
        shadow: '#030c10b8', shadowLength: 1, warm: '#96dcdc29', cool: '#03080e66',
        unseen: '#020a0ea8', tint: '#7ca8b0', road: '#5e8280b3', water: '#123c50', men: 1.5,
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
    buildings: {
      openWall: '#8e8679', openFloor: '#9d978a',
      solid: 'roof', yardWall: '#b8976a', yardFloor: '#c9a97a',
      roofs: ['#8c5a44', '#6f6a66', '#9a6a4c', '#5f6670'],
    },
    camp: { tape: '#7860328c', label: '#6e582eb3', trucks: true },
    wash: { outer: '#a0825647', inner: '#c4aa7859' },
    water: { edge: '#6e604680', body: '#55727a', ripple: '#bed7dc66' },
    marsh: { fill: '#4c5a368c', pools: '#405452a6', reeds: '#3c4c22bf' },
    paved: { fill: '#a7a297' },
    ravine: { rim: '#5a564e73', wall: '#6a665c', floor: '#47443d', stream: '#96aaaf99' },
    road: {
      style: 'street', edge: '#8a857a', surface: '#5e5d59', mark: '#e6dcb499',
      trackEdge: '#aa8c5e40', trackSurface: '#aa8c5e66',
    },
    cliff: { lip: '#cfc9bb', ledge: '#9b958a', face: '#6e695f', crack: '#3a3732', shadow: '#1e1e1e52', boulder: '#8b857a', touch: 'brick' },
    crossing: { ford: '#96a082e6', fordStones: '#6e6854e6', deck: '#8d8a84', planks: '#3c3c3c66', rails: '#6b6964' },
    wire: { posts: '#5d4630', wire: '#38362f' },
    traps: { steel: '#45464a', shine: '#aaacaabf' },
    light: {
      noon: {
        ramp: ['#d6b49e', '#e4c8b0', '#efdac4', '#f8ebda'], edge: '#c0937c', lit: '#fffaf0',
        shadow: '#2c7a8c9e', shadowLength: 0.6, warm: '#fffae61a', cool: '#e6786e24',
        unseen: '#22607066', tint: '#fff6ee', road: '#8a8688', water: '#4a9cae', men: 1,
      },
      sunset: {
        ramp: ['#6c5a55', '#7e6a60', '#94806f', '#ab937c'], edge: '#54443f', lit: '#c8ab8a',
        shadow: '#1c142499', shadowLength: 1.05, warm: '#ff965a47', cool: '#2810366b',
        unseen: '#180e2094', tint: '#ffd4b0', road: '#4a4148', water: '#4f6470', men: 1.1,
      },
      dusk: {
        ramp: ['#46365e', '#5e446c', '#7e5678', '#a26c80'], edge: '#33284c', lit: '#e09a90',
        shadow: '#120c2ab0', shadowLength: 1.15, warm: '#ff78643d', cool: '#0e0a4678',
        unseen: '#0c08289e', tint: '#d4a4c0', road: '#352c4c', water: '#443a74', men: 1.25,
      },
      night: {
        ramp: ['#1c2740', '#283653', '#374968', '#4a5e7e'], edge: '#121a2e', lit: '#90acc8',
        shadow: '#03060fb8', shadowLength: 1, warm: '#a0c0f029', cool: '#04081866',
        unseen: '#030610a8', tint: '#7e94c2', road: '#141c30', water: '#1a3a60', men: 1.5,
      },
    },
  },
}

/** A biome's look; an unknown id falls back to the desert. */
export const biomeLook = (id: string): BiomeLook => (BIOMES as Record<string, BiomeLook>)[id] ?? BIOMES.desert
/** A fresh copy of the looks as they are in this file (the lab starts from it). */
export const biomeDefaults = (): typeof BIOMES => JSON.parse(JSON.stringify(BIOMES))
