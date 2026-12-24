// The film after a lost battle (Matt 2026-12-24: "just something fun to look at so you didn't feel too bad about
// losing"). Our side poses for a victory photo too soon; our own flagpole starts a chain of accidents and a water
// tower lands on the lot of us (Matt: it must be the player's side that is crushed). Played straight, no words but HQ's. It plays on the ground the battle was lost on
// (ui/loss-film.ts acts it out), before the report; a tap skips it. The defeat tune plays under it.
import type { Cinematic } from './cinematics'

export const LOSS = {
  /** play it at all; seconds from losing to the film */
  on: true,
  delay: 1.6,
  film: {
    name: 'Lost battle (the victory photo)',
    scene: 'lost',
    title: '',
    music: '',
    lines: [
      { at: 9.9, from: 'HQ', text: 'Lieutenant, this is HQ. What was that noise?' },
      { at: 12.3, from: 'HQ', text: 'Never mind. Regroup and hit them again!' },
    ],
    chapterAt: 15,
    seconds: 15.2,
    typing: 32,
    fade: 0.9,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#e6d39e' },
    camera: { sweep: 0, push: 1, horizon: 0.5, horizonPhone: 0.5 },
    depth: {},
    colours: { skyTop: '#111111' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0, vignette: 0.6 },
  } as Cinematic,
}
