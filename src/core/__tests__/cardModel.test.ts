import { describe, expect, it } from 'vitest'
import {
  buildCardShareUrl,
  computeCombatPower,
  computeRadarPolygonPoints,
  decodeCardFromToken,
  encodeCardToToken,
  generateHybridCard,
  parseBinderJson,
  resolveCardArtUrl,
  serializeBinderJson,
  STARTER_CARDS,
} from '../cardModel'

describe('FurDex cardModel (3D 闪卡数据 / 基因融合抽卡 / 分享编码 / 图鉴册)', () => {
  it('ships 3 starter cards with valid combat power and hexagonal radar coordinates', () => {
    expect(STARTER_CARDS).toHaveLength(3)
    const cp = computeCombatPower(STARTER_CARDS[0].stats)
    expect(cp).toBeGreaterThan(2000)

    const pts = computeRadarPolygonPoints(STARTER_CARDS[0].stats, 100, 100, 80)
    expect(pts.split(' ')).toHaveLength(6)
    expect(resolveCardArtUrl(STARTER_CARDS[0], '/furdex/')).toBe('/furdex/demo/DSC_8012.jpg')
  })

  it('fuses two species into a complete hybrid collectible card', () => {
    const hybrid = generateHybridCard('fox', 'dragon')
    expect(hybrid.species).toContain('狐龙')
    expect(hybrid.skills).toHaveLength(2)
    expect(hybrid.hp).toBeGreaterThanOrEqual(220)
    expect(hybrid.artPresetKey).toBe('procedural')
  })

  it('round-trips cards through URL-safe share tokens while stripping ephemeral blob URLs', () => {
    const customCard = {
      ...STARTER_CARDS[1],
      name: '限定电音柴狼',
      artPresetKey: 'custom' as const,
      customArtUrl: 'blob:http://localhost/temp-secret-id',
    }
    const token = encodeCardToToken(customCard)
    const decoded = decodeCardFromToken(token)
    expect(decoded).not.toBeNull()
    expect(decoded!.name).toBe('限定电音柴狼')
    expect(decoded!.artPresetKey).toBe('procedural')
    expect(decoded!.customArtUrl).toBeUndefined()

    const url = buildCardShareUrl('https://lingxi-fur.github.io/furdex/', STARTER_CARDS[0], true)
    expect(url).toContain('?view=1#c=')
    expect(decodeCardFromToken('invalid!!!')).toBeNull()
  })

  it('serializes and restores FurDex collector binders safely', () => {
    const raw = serializeBinderJson(STARTER_CARDS)
    const restored = parseBinderJson(raw)
    expect(restored).not.toBeNull()
    expect(restored).toHaveLength(3)
    expect(restored![2].name).toBe(STARTER_CARDS[2].name)
    expect(parseBinderJson('not-json')).toBeNull()
  })
})
