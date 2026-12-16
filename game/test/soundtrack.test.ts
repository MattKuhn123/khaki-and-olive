// The Soundtrack lists the songs of the operations; beating a map unlocks the song assigned to it.
import { describe, expect, it } from 'vitest'
import { soundtrack } from '../src/sim/soundtrack'

const M = [{ id: 'a', name: 'Operation A', music: 'theme1' }, { id: 'b', name: 'Operation B', music: 'theme2' }, { id: 'c', name: 'Operation C', music: 'theme1' }, { id: 'd', name: 'Operation D', music: 'gone' }]

describe('Soundtrack', () => {
  it('lists each song once, in the order the operations use them, and none are open before a win', () => {
    const t = soundtrack(M, () => false)
    expect(t.map(x => x.id)).toEqual(['theme1', 'theme2'])
    expect(t.every(x => !x.unlocked)).toBe(true)
  })
  it('beating a map unlocks the song assigned to it', () => {
    const t = soundtrack(M, id => id === 'b')
    expect(t.map(x => x.unlocked)).toEqual([false, true])
  })
  it('a song shared by two maps opens on either win, and names the first map while locked', () => {
    expect(soundtrack(M, () => false)[0].from).toBe('Operation A')
    expect(soundtrack(M, id => id === 'c')[0].unlocked).toBe(true)
  })
  it('a song that was taken out of the soundtrack is not listed', () => {
    expect(soundtrack(M, () => true).some(x => x.id === 'gone')).toBe(false)
  })
})
