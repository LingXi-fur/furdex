import { describe, expect, it } from 'vitest'
import { buildArchive, openArchive } from '../binderArchive'
import { mergeCards, parseBinderJson, serializeBinderJson, STARTER_CARDS, readCard } from '../cardModel'

describe('binder exchange and private archive', () => {
  it('restores text from both versions, including credits and stats', async () => {
    for (const raw of [serializeBinderJson(STARTER_CARDS), buildArchive(STARTER_CARDS)]) {
      expect(await openArchive(raw)).toEqual(STARTER_CARDS)
    }
  })
  it('discards unknown fields, URLs and invalid enums from imported cards', () => {
    const c = readCard({name:'示例', element:'constructor', rarity:'toString', customArtUrl:'test', artPresetKey:'custom', extra:'hidden', skills:[{},null]})!
    expect(c.artPresetKey).toBe('procedural')
    expect(c.customArtUrl).toBeUndefined()
    expect(c).not.toHaveProperty('extra')
    expect(c.element).toBe(STARTER_CARDS[0].element)
    expect(c.rarity).toBe(STARTER_CARDS[0].rarity)
    expect(c.skills[1]).toEqual(STARTER_CARDS[0].skills[1])
  })
  it('refuses truncated and invalid archives without accepting a partial collection', async () => {
    expect(parseBinderJson('{"cards":[{"name":"a"},null]}')).toBeNull()
    const item = STARTER_CARDS[0]
    expect(parseBinderJson(serializeBinderJson([item, item]))).toBeNull()
    for (const raw of ['{}', '{"cards":[]}', '{"version":3}', '{"format":"furdex","version":2,"cards":[{"name":"A","art":"https://invalid.test/a.png"}]}']) {
      await expect(openArchive(raw)).rejects.toThrow()
    }
    expect(() => buildArchive([{...item,artPresetKey:'custom',customArtUrl:'blob:old'}])).toThrow()
  })
  it('adds only new IDs and never mutates the old collection', () => {
    const old = [STARTER_CARDS[0]]
    const next = mergeCards(old,[{...old[0], name:'other name'},STARTER_CARDS[1]])
    expect(next).toEqual([STARTER_CARDS[1],old[0]])
    expect(old).toHaveLength(1)
  })
})
