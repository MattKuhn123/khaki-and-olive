// The soundtrack: songs are text kept in data/songs.ts. The music lab adds and removes them, so these
// rules make sure that whatever is in the list can play, and that nothing ever points at a missing song.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { themeId, themeOf } from '../src/audio/theme'
import { skirmishMap } from '../src/missions/skirmish'
import { beepboxLink, carryLayers, clock, hashOf, SHORT_LOOP_SECONDS, songInfo } from '../src/audio/song-info'
import { MAPS } from '../src/data/maps'
import { STINGS, THEMES, type Layers } from '../src/data/songs'
import { TITLE } from '../src/data/title'
import { allMissions } from '../src/missions'

const bb = new Function(readFileSync(new URL('../src/audio/vendor/beepbox_synth.min.js', import.meta.url), 'utf8') + '\n;return beepbox;')()
// Two songs kept here word for word, so replacing a song in the music lab never breaks a rule about reading songs.
const INTRO_SONG = '9n64s1k0l02e03t1xa7g0aj07r3i0o333443T7v1ue8f10p9q023d19H-SstrsrBzjAqihh6IcE0T7v1u71f50p61770q72d42g3q0F21a90k762d06HT-SRJJJJIAAAAAh0IaE1c11T7v2u70f40p61770q72f5q0E21990l65d06HT-SRJJJJIAAAAAh0IaE1c11T7v3u71f50p61770q72d42g3q0F21a90k762d06HT-SRJJJJIAAAAAh0IaE1c11T7v1ue8f10p9q023d19H-SstrsrBzjAqihh6IcE0T7v3u70f40p61770q72f5q0E21990l65d06HT-SRJJJJIAAAAAh0IaE1c11T4v1uf0f0q011z6666ji8k8k3jSBKSJJAArriiiiii07JCABrzrrrrrrr00YrkqHrsrrrrjr005zrAqzrjzrrqr1jRjrqGGrrzsrsA099ijrABJJJIAzrrtirqrqjqixzsrAjrqjiqaqqysttAJqjikikrizrHtBJJAzArzrIsRCITKSS099ijrAJS____Qg99habbCAYrDzh00E0T4v1uf0f0q011z6666ji8k8k3jSBKSJJAArriiiiii07JCABrzrrrrrrr00YrkqHrsrrrrjr005zrAqzrjzrrqr1jRjrqGGrrzsrsA099ijrABJJJIAzrrtirqrqjqixzsrAjrqjiqaqqysttAJqjikikrizrHtBJJAzArzrIsRCITKSS099ijrAJS____Qg99habbCAYrDzh00E0T4v1uf0f0q011z6666ji8k8k3jSBKSJJAArriiiiii07JCABrzrrrrrrr00YrkqHrsrrrrjr005zrAqzrjzrrqr1jRjrqGGrrzsrsA099ijrABJJJIAzrrtirqrqjqixzsrAjrqjiqaqqysttAJqjikikrizrHtBJJAzArzrIsRCITKSS099ijrAJS____Qg99habbCAYrDzh00E0T4v2uf0f0q011z6666ji8k8k3jSBKSJJAArriiiiii07JCABrzrrrrrrr00YrkqHrsrrrrjr005zrAqzrjzrrqr1jRjrqGGrrzsrsA099ijrABJJJIAzrrtirqrqjqixzsrAjrqjiqaqqysttAJqjikikrizrHtBJJAzArzrIsRCITKSS099ijrAJS____Qg99habbCAYrDzh00E0bxN8Q4zk0kid18R274z0idg4x4h4h818h4h4i0i4h4h4w218Q4zk0wid18R0h4h4h4g4xcOcOc0p2ixITjZmpJvh5pHYciK-XHrLtSK-XHrLtSK-XHrLtSKXCYnfUH5XdvMcITy_gwLsR-MIvuYNSybS69ntdQ_hdHWaq_3FFKrW9yVGFFjpvepnjiCzXOoeCD8OWGWWKL-5IzzCljjjNennjiFVJ1PGq_SRR_MJAqaJ6oKqxcHKKSrn-VCLMkGcJdQWSyQNoVBVOGGEz5dQ_1dHWaq_3FFKrW9yVGFFjpvevnjiCzXOoeCD8OWGWWKL-5IzzmljjjNennjiFVJ1PGq_SRR_MJAqaR6oKqxcHKKSrn-VCLMkGcJdQWSyQNoPbNd4AqHK9k2UMn5XCnyqGGyezWsyWfzOAklWzkxi1UF2k3RlelARkU5wI7jz5BV6lPCrtjBpdlelARkVmjli1tckwuWxvll5ZlkhN0a6nRlhvll4uTt5ZlknRlh7ll5ZlknRlh61jbYibhhAp56hAp6hhAp56hAogp56hAkp6hyKhhApd6hAsFAkp6hhAp6hAkp6hhAp6hAkp6hhAp6hAkp6hhAp05d602-wLE8W2-wLjahhhhO1vAk2Qk2V17gnQ5-hhhhO1vghV50J50KgnQ5-hhhhE2Q2Q2Q2Qkkkkkkkkkkkk2Qk2Qk2Q5f85Z1vghQ5Z1vAk4pO1vgnQ4t1vgnV517j4s8a21j5E2QOBk9ya8a23qN6zoOy2wwSJKzq8a21j5yaOWdyzB0G0G23yJKzq2E2E8dHbEScEawawaw9d0k4CkKzKwG0G0G0KWVKzGaek2E2E8eWSWdEawawwSIKzoOwG0G0G0KW2XKzKwG0G0G0KWVKzGaek8a23KJKzq8a23qOWdza8a23qSWdEwE8eaOWdyzB0G0G23yJKzq2E2E8dHbEScEawawawbKwKXEXEawawaw9CkCqp8OhG9gFd17hghQ4qylagAz88-E5E5EE8WoLN0AawwO2388cwwO2388cwwO2388cwwO2388cwwO2388058lg94j8l0l0ioK0Iwawawawawawawb82O0G0G0G0G0G0G0Iwb82E2E2E2E2E2E2O0Iwawawbg2E2E2E2O0Iwawawawawawawb82O0G0G0G0G0G0G0Iwb82E2E2P0G0H0G0F0awaIawbA0G0G0G0Iwb82E2E2E2E2E2E2O0Iwawawawawawawb82O0G0G0G0G0G0G0Iwb82E2E20' // 2 bars once, then a loop of 4, at tempo 97
const SHORT_SONG = '9n63sbk0l00e0ft3Ma7g0fj08r0i0o222432T0v1u13f10o5q00d03w5h1E0T1v1u17f0q00d03A1F0B0Q200ePb793E3617628637T1v1u16f0q00d03A0F0B0Q0000Pff00E1617T1v2u16f0q00d03A0F0B0Q0000Pff00E1617T0v2u13f10o5q00d03w5h1E0T1v2u17f0q00d03A1F0B0Q200ePb793E3617628637T4v1uf0f0q011z6666ji8k8k3jSBKSJJAArriiiiii07JCABrzrrrrrrr00YrkqHrsrrrrjr005zrAqzrjzrrqr1jRjrqGGrrzsrsA099ijrABJJJIAzrrtirqrqjqixzsrAjrqjiqaqqysttAJqjikikrizrHtBJJAzArzrIsRCITKSS099ijrAJS____Qg99habbCAYrDzh00E0T4v3uf0f0q011z6666ji8k8k3jSBKSJJAArriiiiii07JCABrzrrrrrrr00YrkqHrsrrrrjr005zrAqzrjzrrqr1jRjrqGGrrzsrsA099ijrABJJJIAzrrtirqrqjqixzsrAjrqjiqaqqysttAJqjikikrizrHtBJJAzArzrIsRCITKSS099ijrAJS____Qg99habbCAYrDzh00E0T4v2uf0f0q011z6666ji8k8k3jSBKSJJAArriiiiii07JCABrzrrrrrrr00YrkqHrsrrrrjr005zrAqzrjzrrqr1jRjrqGGrrzsrsA099ijrABJJJIAzrrtirqrqjqixzsrAjrqjiqaqqysttAJqjikikrizrHtBJJAzArzrIsRCITKSS099ijrAJS____Qg99habbCAYrDzh00E0b000id18Q4zlllg004w0i018Q4zgid18Q4h8h4x4i4h8h4x4i4h8h4x4i4h8h4x4i4h4i4hch514h4x4i4h8h4x8z4yci8N8zp29TIR-eaFAXZCzX4FDBSFAYnQOFALw0O-Ti-CtKGpe_OXFDBSFALJQLJQLFCPuz-X4RSq_73pE-YOXOXOXw0HtCLrKnunununtglBjnIPbLbLbLbKXHtCLrKnunununtnmlhpXyGV5zIVlCLU2kOnRWnSsnQPPllCPBq5dmjBq5dmjBkR-AEf5Z2wYnQa2-0bXO-zkEf5Z2wXZd7PhOl1ULEk5ZhvknQqB1T-jgFHZAgI7jljljGkRkOIb1QwbdvzyGpe_H4RSFALw0OZCR_tOp0kR-AEy6CyyC_kEGFwaaW05d6s8W2e18QAph7BnkQlAumhYEhQ4th6AkEmEFF5OieEzSyfB2ewzG8Sic0J96iPhAnjyqcHaDc8ZMzVgzE8Wyf9F8Wqif88YwzX8ozSifaEzSOfbHtGEPb8ZMzVt2fp8YKyfr8YKJOGzcIzT2fBQ8ZAzOW8ZIzOWTaGcOOfs8-ngzFAzHAzUKifbCOqFFCOu8T9O54X0DE7Ew2uAuywDE7EF9Wqad0DE7EF9WhWa1Wa1W4zQkkkkk0bc_Ryt8ZgW9S4PY4-MfIrhfIzX6MjX6NhShfIzX6MjX0-NIA-OfIr1fIr57p4-OfIr1fI3X6Xhh8kklkkkkk00' // a loop of about half a minute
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
  it('a skirmish plays a song from an operation on the same ground, the same one every time for a code', () => {
    for (const biome of ['desert', 'alpine', 'swamp', 'urban'] as const) {
      const heard = new Set<string>()
      for (let n = 1; n <= 6; n++) {
        const id = skirmishMap({ biome, n }).music!
        expect(MAPS.custom.some(m => m.biome === biome && m.music === id), id).toBe(true)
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
    expect(hashOf(`https://www.beepbox.co/#${INTRO_SONG}`)).toBe(INTRO_SONG)
    expect(hashOf(`  ${INTRO_SONG} `)).toBe(INTRO_SONG)
    const i = songInfo(bb, INTRO_SONG)
    expect(i.introBars).toBe(2) // it plays 2 bars once, then loops 4
    expect(i.loopBars).toBe(4)
    expect(i.loopSeconds).toBeCloseTo(4 * 8 * 60 / 97, 5)
    expect(i.seconds).toBeGreaterThan(i.loopSeconds)
  })
  it(`a loop shorter than ${SHORT_LOOP_SECONDS} seconds gets a "short loop" flag, so you can see which songs get repetitive over a 5 to 10 minute mission`, () => {
    expect(SHORT_LOOP_SECONDS).toBe(60)
    expect(songInfo(bb, SHORT_SONG).loopSeconds).toBeLessThan(SHORT_LOOP_SECONDS)
  })
  it('text that is not a BeepBox song is turned down with a plain sentence', () => {
    expect(() => songInfo(bb, '')).toThrow('Paste a BeepBox link first.')
    expect(() => songInfo(bb, 'hello world')).toThrow("That isn't a BeepBox song link.")
  })
  it('replacing a song with a new link keeps its channel tags: notes and drums each keep theirs in order, new channels play always, and there is always something to hear', () => {
    const notes = (n: number) => Array(n).fill({ drum: false }), drums = (n: number) => Array(n).fill({ drum: true })
    const layers = { base: [0], calm: [1], combat: [3] } // channel 2 is off, 3 is the drums
    const was = [...notes(3), ...drums(1)]
    expect(carryLayers(layers, was, was)).toEqual(layers)
    expect(carryLayers(layers, was, [...notes(4), ...drums(1)])).toEqual({ base: [0, 3], calm: [1], combat: [4] })
    expect(carryLayers(layers, was, notes(1))).toEqual({ base: [0], calm: [], combat: [] })
    expect(carryLayers({ base: [1], calm: [], combat: [] }, notes(2), notes(1))).toEqual({ base: [0], calm: [], combat: [] })
  })
  it('lengths read as minutes and seconds', () => {
    expect(clock(65)).toBe('1:05')
    expect(clock(59.6)).toBe('1:00')
  })
})
