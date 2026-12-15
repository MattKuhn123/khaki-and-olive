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
  },
}

/** A biome's look; an unknown id falls back to the desert. */
export const biomeLook = (id: string): BiomeLook => (BIOMES as Record<string, BiomeLook>)[id] ?? BIOMES.desert
/** A fresh copy of the looks as they are in this file (the lab starts from it). */
export const biomeDefaults = (): typeof BIOMES => JSON.parse(JSON.stringify(BIOMES))
