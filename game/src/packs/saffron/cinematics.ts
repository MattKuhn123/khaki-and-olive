// SAFFRON & VIOLET's chapter films, played before a chapter's first battle: what each says, its song, its camera and its
// colours (what the settings mean: src/data/cinematics.ts). The scenes are painted in film-scenes.ts.
import type { Cinematic } from '../../data/cinematics'
export type { CineLine, Cinematic } from '../../data/cinematics'

export const CINEMATICS: Record<string, Cinematic> = {
  desert: {
    name: 'Farmland (the far hedge)',
    scene: 'desert',
    music: 'christlag',
    lines: [
      { at: 1.4, from: 'Marshal', text: 'A fine harvest, my lord. The wheat is gold, and the bells are ringing.' },
      { at: 5.4, from: 'Marshal', text: 'Those are not our banners behind the hedge.' },
      { at: 8.4, from: 'Marshal', text: 'They have come for the bread. Let us not offer them any!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#ffe9b0' },
    camera: { sweep: 0.7, push: 1.07, horizon: 0.44, horizonPhone: 0.42 },
    depth: { sky: 0.04, hills: 0.1, village: 0.2, host: 0.27, hedge: 0.3, field: 0.42, men: 0.62, lens: 1.1 },
    colours: { skyTop: '#6f9fc4', skyMid: '#f0cfa0', horizon: '#ffe0a0', sun: '#fff6d8', hillFar: '#b79a78', hill: '#b9b357', hillShade: '#8b9440', hedge: '#33461c', hedgeLit: '#75893a', stubble: '#e6bd58', stubbleShade: '#a87628', near: '#a9812f', nearShade: '#4f3a16', ear: '#e6ad3c', earShade: '#6b4416' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.5, vignette: 0.55 },
  },
  swamp: {
    name: 'Deep forest (under the leaves)',
    scene: 'swamp',
    music: 'nunkomm',
    lines: [
      { at: 1.4, from: 'Marshal', text: 'Stay close, my lord. The sun does not come down this far.' },
      { at: 5.2, from: 'Marshal', text: 'I do not wish to alarm you, but the ferns are wearing helmets.' },
      { at: 8.6, from: 'Marshal', text: 'And what are they hauling, under a cloth as long as a barn?' },
    ],
    chapterAt: 12.2,
    seconds: 16.6,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#e9f2b4' },
    camera: { sweep: 0.6, push: 1.07, horizon: 0.44, horizonPhone: 0.42 },
    depth: { sky: 0.04, wood: 0.1, carts: 0.14, trees: 0.24, watchers: 0.28, ferns: 0.32, men: 0.6, lens: 1.3 },
    colours: { skyTop: '#3f5a44', skyMid: '#8fae7c', horizon: '#c9d8a0', farTree: '#7f9c78', farLit: '#a3bb8c', tree: '#4d6a52', treeLit: '#7e9a68', near: '#2c3a2a', nearLit: '#5d7040', floorFar: '#7d9560', floor: '#4a5f34', floorNear: '#1f2a18', path: '#6b5a38', fern: '#24381f', fernLit: '#57783a', lens: '#0f1710', lensLit: '#22321c' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.5, vignette: 0.62 },
  },
  alpine: {
    name: 'Mountains (the high road)',
    scene: 'alpine',
    music: 'cross',
    lines: [
      { at: 1.4, from: 'Marshal', text: 'Up we go, my lord. They can see us from there. And from there. And there.' },
      { at: 6.2, from: 'Marshal', text: 'Hold the horses. Something is coming down the road.' },
      { at: 9.4, from: 'Marshal', text: 'I shall ask the clerk what that was. He will be wrong.' },
    ],
    chapterAt: 12.8,
    seconds: 17.2,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#ffe2b8' },
    camera: { sweep: 0.6, push: 1.07, horizon: 0.47, horizonPhone: 0.43 },
    depth: { sky: 0.04, far: 0.08, peaks: 0.15, road: 0.3, men: 0.6, lens: 1.3 },
    colours: { skyTop: '#2f3160', skyMid: '#8a6c9c', horizon: '#f3b69a', farRock: '#8277a4', farLit: '#a48bb0', farSnow: '#e6c8cf', rock: '#4c4a72', rockLit: '#75658c', snow: '#f0dfe4', pine: '#2c3350', roadSnow: '#e9dfee', roadShade: '#a9a6cc', road: '#a18f9e', near: '#e3ddf0', nearShade: '#8a8cba' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.5, vignette: 0.58 },
  },
}

export const cineIds = () => Object.keys(CINEMATICS)
