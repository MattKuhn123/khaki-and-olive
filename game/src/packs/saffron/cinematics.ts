// SAFFRON & VIOLET's chapter films, played before a chapter's first battle: what each says, its song, its camera and its
// colours (what the settings mean: src/data/cinematics.ts). The scenes are painted in film-scenes.ts.
import type { Cinematic } from '../../data/cinematics'
export type { CineLine, Cinematic } from '../../data/cinematics'

export const CINEMATICS: Record<string, Cinematic> = {
  desert: {
    name: 'Farmland (the far hedge)',
    scene: 'desert',
    music: 'ellacombe',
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
}

export const cineIds = () => Object.keys(CINEMATICS)
