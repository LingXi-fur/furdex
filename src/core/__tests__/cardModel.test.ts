import { describe, expect, it } from 'vitest'
import {
  buildCardShareUrl,
  newCard,
  computeCombatPower,
  computeRadarPolygonPoints,
  decodeCardFromToken,
  decodeStudioCardFromToken,
  encodeCardToToken,
  generateHybridCard,
  parseBinderJson,
  RARITY_THEMES,
  resolveCardArtUrl,
  serializeBinderJson,
  STARTER_CARDS,
} from '../cardModel'
import { A4_300DPI_H, A4_300DPI_W, computeA4NineUpSlots } from '../cardCanvasExporter'

it('a first edit is independent, contains no sample attribution and requests no demo photo', () => {
  const a = newCard()
  const b = newCard(false)
  expect(a.id).not.toBe(b.id)
  expect(STARTER_CARDS.some(c => c.id === a.id)).toBe(false)
  expect([a.maker,a.photographer,a.socialHandle,a.conTag]).toEqual(['','','',''])
  expect(resolveCardArtUrl(a)).toBeNull()
  a.stats.social = 1
  expect(b.stats.social).not.toBe(1)
  expect(decodeCardFromToken(encodeCardToToken(a))?.name).toBe(a.name)
})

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

  it('includes 8 holographic card frames and exact mirrored A4 9-up 300DPI print coordinates', () => {
    expect(Object.keys(RARITY_THEMES)).toHaveLength(8)
    expect(RARITY_THEMES.MECHA).toBeDefined()
    expect(RARITY_THEMES.WAFU).toBeDefined()
    expect(RARITY_THEMES.AURORA).toBeDefined()

    const frontSlots = computeA4NineUpSlots(false)
    const backSlots = computeA4NineUpSlots(true)
    expect(frontSlots).toHaveLength(9)
    expect(backSlots).toHaveLength(9)
    // Slot 0 front (col 0) aligns with Slot 0 back (col 2) for long-edge duplex flip
    expect(frontSlots[0].col).toBe(0)
    expect(backSlots[0].col).toBe(2)
    expect(frontSlots[0].x).toBeGreaterThan(0)
    expect(frontSlots[8].x + frontSlots[8].w).toBeLessThan(A4_300DPI_W)
    expect(frontSlots[8].y + frontSlots[8].h).toBeLessThan(A4_300DPI_H)
  })

  it('decodes Fursona Studio handoff tokens into privacy-clean 3D cards with custom vector SVG portraits', () => {
    const toTok = (obj: unknown) => {
      const bytes = new TextEncoder().encode(JSON.stringify(obj))
      let bin = ''
      for (const b of bytes) bin += String.fromCharCode(b)
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    }
    const tok = toTok({
      n: '凌浠',
      sp: 'dragon',
      ex: 'grin',
      c: ['#40c6c6', '#fff7ef', '#1273dd', '#e11d48', '#f37d9f'],
    })
    const card = decodeStudioCardFromToken(tok, true)
    expect(card).not.toBeNull()
    expect(card!.name).toBe('凌浠')
    expect(card!.rarity).toBe('AURORA')
    expect(card!.maker).toBe('')
    expect(card!.photographer).toBe('')
    expect(card!.socialHandle).toBe('')
    expect(card!.studioPortrait?.colors).toEqual(['#40C6C6', '#FFF7EF', '#1273DD', '#E11D48', '#F37D9F'])

    const svgUrl = resolveCardArtUrl(card!)
    expect(svgUrl).toMatch(/^data:image\/svg\+xml;charset=utf-8,/)
    const decodedSvg = decodeURIComponent(svgUrl!.split(',')[1])
    expect(decodedSvg).toContain('#40C6C6')
    expect(decodedSvg).toContain('#E11D48')

    // Round-trip via share token preserves Studio portrait cleanly
    const reDecoded = decodeCardFromToken(encodeCardToToken(card!))
    expect(reDecoded?.studioPortrait).toEqual(card!.studioPortrait)

    // Invalid species / hex rejected cleanly
    expect(decodeStudioCardFromToken('bad!!!')).toBeNull()
    expect(decodeStudioCardFromToken(toTok({ sp: 'cat', c: ['#111111','#222222','#333333','#444444','#555555'] }))).toBeNull()
    expect(decodeStudioCardFromToken(toTok({ sp: 'fox', c: ['<script>','#222222','#333333','#444444','#555555'] }))).toBeNull()
  })
})
