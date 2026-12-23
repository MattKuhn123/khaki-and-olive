// The ending (Matt 2026-12-16): winning the campaign's finale (the mission flagged in the campaign lab)
// starts from the last frame of the battle just won; the camera pulls back, slowly, and the battlefield
// turns out to be a sandbox. A flashlight lies beside it. The last beat: the flashlight switches on.
// Nothing is explained, there is no text. Tap anywhere skips it.

export const ENDING = {
  /** a pack's own ending: films (ids from data/cinematics.ts) played one after another instead of the pull-back; empty = the pull-back.
   *  The first one's song plays through all of them, and a tap skips the lot. */
  reel: [] as string[],
  /** the song the short outro belongs to (an id from data/songs.ts); it plays under the light coming on */
  music: { theme: 'theme5' as string, outroFrom: 9, outroTo: 10 },
  /** seconds from the win before the ending starts (the victory sting plays first) */
  delay: 3.2,
  /** the fade in from black, then a beat on the battle before the camera starts to pull back */
  fadeIn: 1.0,
  beat: 1.2,
  /** the slow pull-back, then the dark beat before the light comes on, how long the light holds, the fade to black */
  pullBack: 16,
  dark: 1.6,
  hold: 4.5,
  fadeOut: 1.6,
  /** how long the light takes to come up (it flickers once as it catches) */
  lightUp: 0.5,
  /** how big the battlefield ends up, as a share of the screen: laptop, phone */
  endScale: 0.34,
  endScalePhone: 0.52,
  /** how dark the room gets (0-1) */
  night: 0.68,
}
