// The soundtrack: songs are text kept in data/songs.ts. The music lab adds and removes them, so these
// rules make sure that whatever is in the list can play, and that nothing ever points at a missing song.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { themeId, themeOf } from '../src/audio/theme'
import { skirmishMap } from '../src/missions/skirmish'
import { beepboxLink, clock, hashOf, SHORT_LOOP_SECONDS, songInfo } from '../src/audio/song-info'
import { MAPS } from '../src/data/maps'
import { STINGS, THEMES, type Layers } from '../src/data/songs'
import { TITLE } from '../src/data/title'
import { allMissions } from '../src/missions'

const bb = new Function(readFileSync(new URL('../src/audio/vendor/beepbox_synth.min.js', import.meta.url), 'utf8') + '\n;return beepbox;')()
const LAYERS = ['base', 'calm', 'combat'] as const

describe('The soundtrack: every song can play', () => {
  it('the game always has at least one song, and every song has a name and a BeepBox song that reads', () => {
    expect(Object.keys(THEMES).length).toBeGreaterThan(0)
    for (const [id, t] of Object.entries(THEMES)) {
      expect(t.name.trim(), id).not.toBe('')
      expect(() => songInfo(bb, t.hash), id).not.toThrow()
    }
    for (const [id, s] of Object.entries(STINGS)) expect(() => songInfo(bb, s.hash), id).not.toThrow()
  })
  it('each song\'s layers name only channels it has, and no channel is in two layers; something plays always', () => {
    for (const [id, t] of Object.entries(THEMES)) {
      const n = songInfo(bb, t.hash).channels.length
      const all = LAYERS.flatMap(l => (t.layers as Layers)[l])
      for (const ch of all) expect(Number.isInteger(ch) && ch >= 0 && ch < n, `${id} channel ${ch}`).toBe(true)
      expect(new Set(all).size, `${id}: a channel is in two layers`).toBe(all.length)
      expect(all.length, `${id}: every channel is off`).toBeGreaterThan(0)
    }
  })
})

describe('The soundtrack: taking a song back out to BeepBox', () => {
  it('a song\'s BeepBox link is beepbox.co plus its text, untouched: what you copy is what was pasted, and BeepBox reads it', () => {
    for (const [id, t] of [...Object.entries(THEMES), ...Object.entries(STINGS)]) {
      const link = beepboxLink(t.hash)
      expect(link, id).toBe('https://www.beepbox.co/#' + t.hash)
      expect(hashOf(link), id).toBe(t.hash)
      expect(() => songInfo(bb, hashOf(link)), id).not.toThrow()
    }
  })
})

describe('The soundtrack: which song plays', () => {
  it('a map plays the song it names; with none named, Theme 1: the ground never picks the song', () => {
    expect(themeId('theme5')).toBe('theme5')
    expect(themeId(undefined)).toBe('theme1')
  })
  it('no two maps play the same song', () => {
    const songs = MAPS.custom.map(m => m.music)
    expect(new Set(songs).size, 'no song twice').toBe(songs.length)
  })
  it('a skirmish plays a song named for its ground, the same one every time for a code', () => {
    for (const biome of ['desert', 'alpine', 'swamp', 'urban'] as const) {
      const heard = new Set<string>()
      for (let n = 1; n <= 6; n++) {
        const id = skirmishMap({ biome, n }).music!
        expect(THEMES[id].name.toLowerCase().startsWith(biome), id).toBe(true)
        if (n === 1) expect(skirmishMap({ biome, n }).music).toBe(id)
        heard.add(id)
      }
      expect(heard.size, biome).toBeGreaterThan(1)
    }
  })
  it('a song that has been taken out never means silence: the map falls back to Theme 1, then the first song there is', () => {
    const left = { only: THEMES.theme5 }
    expect(themeId('gone', { theme1: THEMES.theme1 })).toBe('theme1')
    expect(themeId('gone', left)).toBe('only')
    expect(themeOf('gone')).toBe(THEMES.theme1)
  })
  it('every map and the title screen resolve to a song in the list', () => {
    for (const m of MAPS.custom) expect(THEMES[themeId(m.music)], m.name).toBeTruthy()
    expect(THEMES[themeId(TITLE.music.theme)]).toBeTruthy()
    for (const m of allMissions()) expect(THEMES[themeId(m.music)], m.name).toBeTruthy()
  })
})

describe('The music lab: what it tells you about a song', () => {
  it('reads a pasted link whole or as just the part after the #, and says how long the song is and how much of it repeats', () => {
    const t = THEMES.theme5
    expect(hashOf(`https://www.beepbox.co/#${t.hash}`)).toBe(t.hash)
    expect(hashOf(`  ${t.hash} `)).toBe(t.hash)
    const i = songInfo(bb, t.hash)
    expect(i.introBars).toBe(2) // Theme 5 plays 2 bars once, then loops 4
    expect(i.loopBars).toBe(4)
    expect(i.loopSeconds).toBeCloseTo(4 * 8 * 60 / 97, 5)
    expect(i.seconds).toBeGreaterThan(i.loopSeconds)
  })
  it(`a loop shorter than ${SHORT_LOOP_SECONDS} seconds gets a "short loop" flag, so you can see which songs get repetitive over a 5 to 10 minute mission`, () => {
    expect(SHORT_LOOP_SECONDS).toBe(60)
    expect(songInfo(bb, THEMES.theme1.hash).loopSeconds).toBeLessThan(SHORT_LOOP_SECONDS)
  })
  it('text that is not a BeepBox song is turned down with a plain sentence', () => {
    expect(() => songInfo(bb, '')).toThrow('Paste a BeepBox link first.')
    expect(() => songInfo(bb, 'hello world')).toThrow("That isn't a BeepBox song link.")
  })
  it('lengths read as minutes and seconds', () => {
    expect(clock(65)).toBe('1:05')
    expect(clock(59.6)).toBe('1:00')
  })
})
