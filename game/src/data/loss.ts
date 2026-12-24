// The films after a lost battle (Matt 2026-12-24: "just something fun to look at so you didn't feel too bad about
// losing"), one for each ground, always with the player's own side coming to grief (Matt: it must be the player's side
// that loses). Played straight, no words but HQ's. The film of the ground the battle was lost on plays before the report;
// a tap skips it. The defeat tune plays under it. What happens in each: ui/loss-desert.ts, -swamp, -alpine, -urban.
import type { Cinematic, CineLine } from './cinematics'

export const LOSS = {
  /** play them at all; seconds from losing to the film */
  on: true,
  delay: 1.6,
  /** what each is called in the Theater */
  names: { desert: 'The victory photo', swamp: 'The raft', alpine: 'The snowball', urban: 'The wrong building' } as Record<string, string>,
  /** what HQ says over each film's end */
  lines: {
    desert: [
      { at: 9.9, from: 'HQ', text: 'Lieutenant, this is HQ. What was that noise?' },
      { at: 12.3, from: 'HQ', text: 'Never mind. Regroup and hit them again!' },
    ],
    swamp: [
      { at: 9.9, from: 'HQ', text: 'Lieutenant, this is HQ. How deep is that water?' },
      { at: 12.3, from: 'HQ', text: 'Never mind. Regroup and hit them again!' },
    ],
    alpine: [
      { at: 10.3, from: 'HQ', text: 'Lieutenant, this is HQ. We lost sight of you.' },
      { at: 12.5, from: 'HQ', text: 'Never mind. Regroup and hit them again!' },
    ],
    urban: [
      { at: 9.2, from: 'HQ', text: 'Lieutenant, this is HQ. Did you get the building?' },
      { at: 12.4, from: 'HQ', text: 'Never mind. Regroup and hit them again!' },
    ],
  } as Record<string, CineLine[]>,
  /** what every one of them shares */
  film: {
    name: 'Lost battle',
    scene: 'lost',
    title: '',
    music: '',
    lines: [],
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
