import {
  parseStudioPortrait,
  renderStudioPortraitDataUrl,
  STUDIO_SPECIES_LABEL,
  type StudioPortraitSpec,
  type StudioSpecies,
} from './studioPortrait'

export type { StudioPortraitSpec, StudioSpecies } from './studioPortrait'

export type CardRarity =
  | 'UR'
  | 'SSR'
  | 'CYBER'
  | 'PASTEL'
  | 'OBSIDIAN'
  | 'MECHA'
  | 'WAFU'
  | 'AURORA'

export type CardElement = 'frost' | 'flame' | 'cyber' | 'sakura' | 'lunar' | 'forest'

export type ArtPresetKey = 'demo-fox' | 'demo-shiba' | 'demo-leopard' | 'procedural' | 'custom'

export interface FurDexStats {
  fluff: number // 毛茸茸度 10..100
  photogenic: number // 出片率 10..100
  social: number // 社牛值 10..100
  stamina: number // 耐热体力 10..100
  boopability: number // 好rua度 10..100
  chaos: number // 整活指数 10..100
}

export interface FurDexSkill {
  name: string
  cost: string
  damage: string
  desc: string
}

export interface FurDexCard {
  id: string
  cardNo: string
  name: string
  title: string
  species: string
  element: CardElement
  rarity: CardRarity
  hp: number
  artPresetKey: ArtPresetKey
  customArtUrl?: string
  studioPortrait?: StudioPortraitSpec
  accentColor: string
  stats: FurDexStats
  skills: [FurDexSkill, FurDexSkill]
  flavorText: string
  maker: string
  photographer: string
  socialHandle: string
  conTag: string
}

export const RARITY_THEMES: Record<
  CardRarity,
  {
    badge: string
    zh: string
    en: string
    borderGrad: string
    frameBg: string
    surfaceHex: string
    accentHex: string
    textDark?: boolean
  }
> = {
  UR: {
    badge: 'UR · 极光棱镜',
    zh: 'UR 极光棱镜',
    en: 'UR Prismatic',
    borderGrad: 'linear-gradient(135deg, #38BDF8, #C084FC, #F472B6, #FBBF24)',
    frameBg: 'linear-gradient(160deg, #1E1B4B 0%, #0F172A 55%, #1E293B 100%)',
    surfaceHex: '#13162D',
    accentHex: '#38BDF8',
  },
  SSR: {
    badge: 'SSR · 鎏金全息',
    zh: 'SSR 鎏金全息',
    en: 'SSR Gold Holo',
    borderGrad: 'linear-gradient(135deg, #FEF08A, #F59E0B, #EA580C, #FDE047)',
    frameBg: 'linear-gradient(160deg, #271C10 0%, #18181B 55%, #291E12 100%)',
    surfaceHex: '#1D1812',
    accentHex: '#F59E0B',
  },
  CYBER: {
    badge: 'CYBER · 赛博霓虹',
    zh: 'CYBER 赛博霓虹',
    en: 'Cyber Neon',
    borderGrad: 'linear-gradient(135deg, #22D3EE, #6366F1, #EC4899)',
    frameBg: 'linear-gradient(160deg, #090D1F 0%, #0F172A 55%, #1E1033 100%)',
    surfaceHex: '#0B1024',
    accentHex: '#22D3EE',
  },
  PASTEL: {
    badge: 'PASTEL · 樱花甜心',
    zh: 'PASTEL 樱花甜心',
    en: 'Pastel Plush',
    borderGrad: 'linear-gradient(135deg, #FBCFE8, #F472B6, #C4B5FD, #93C5FD)',
    frameBg: 'linear-gradient(160deg, #FFF1F5 0%, #FDF2F8 55%, #F5F3FF 100%)',
    surfaceHex: '#FFF5F8',
    accentHex: '#EC4899',
    textDark: true,
  },
  OBSIDIAN: {
    badge: 'OBSIDIAN · 黑金典藏',
    zh: 'OBSIDIAN 黑金典藏',
    en: 'Obsidian Luxe',
    borderGrad: 'linear-gradient(135deg, #E7E5E4, #D97706, #78716C, #FDE68A)',
    frameBg: 'linear-gradient(160deg, #18181B 0%, #09090B 60%, #1C1917 100%)',
    surfaceHex: '#111113',
    accentHex: '#EAB308',
  },
  MECHA: {
    badge: 'MECHA · 赛博机甲',
    zh: 'MECHA 赛博机甲',
    en: 'Mecha Unit',
    borderGrad: 'linear-gradient(135deg, #A3E635, #22D3EE, #64748B, #84CC16)',
    frameBg: 'linear-gradient(160deg, #111827 0%, #090D16 58%, #14221B 100%)',
    surfaceHex: '#0F151D',
    accentHex: '#A3E635',
  },
  WAFU: {
    badge: 'WAFU · 和风鎏金',
    zh: 'WAFU 和风鎏金',
    en: 'Wafu Crimson Gold',
    borderGrad: 'linear-gradient(135deg, #FCA5A5, #DC2626, #F59E0B, #FEF08A)',
    frameBg: 'linear-gradient(160deg, #2B0B10 0%, #18080A 55%, #2D180A 100%)',
    surfaceHex: '#200B0E',
    accentHex: '#F59E0B',
  },
  AURORA: {
    badge: 'AURORA · 极光冰晶',
    zh: 'AURORA 极光冰晶',
    en: 'Aurora Crystal',
    borderGrad: 'linear-gradient(135deg, #67E8F9, #34D399, #818CF8, #E0F2FE)',
    frameBg: 'linear-gradient(160deg, #062129 0%, #0A192F 55%, #12213B 100%)',
    surfaceHex: '#081D27',
    accentHex: '#5EEAD4',
  },
}

export const ELEMENT_META: Record<
  CardElement,
  { emoji: string; zh: string; en: string; color: string }
> = {
  frost: { emoji: '❄️', zh: '冰霜', en: 'Frost', color: '#38BDF8' },
  flame: { emoji: '🔥', zh: '炽焰', en: 'Flame', color: '#F97316' },
  cyber: { emoji: '⚡', zh: '赛博', en: 'Cyber', color: '#A855F7' },
  sakura: { emoji: '🌸', zh: '治愈', en: 'Sakura', color: '#F472B6' },
  lunar: { emoji: '🌙', zh: '暗夜', en: 'Lunar', color: '#6366F1' },
  forest: { emoji: '🌿', zh: '森林', en: 'Forest', color: '#10B981' },
}

export const HYBRID_SPECIES_LIST = [
  { id: 'fox', emoji: '🦊', zh: '狐', en: 'Fox' },
  { id: 'wolf', emoji: '🐺', zh: '狼', en: 'Wolf' },
  { id: 'dragon', emoji: '🐉', zh: '龙', en: 'Dragon' },
  { id: 'shark', emoji: '🦈', zh: '鲨', en: 'Shark' },
  { id: 'cat', emoji: '🐱', zh: '猫', en: 'Cat' },
  { id: 'bunny', emoji: '🐰', zh: '兔', en: 'Bunny' },
  { id: 'leopard', emoji: '🐆', zh: '雪豹', en: 'Leopard' },
  { id: 'shiba', emoji: '🐕', zh: '柴犬', en: 'Shiba' },
  { id: 'deer', emoji: '🦌', zh: '鹿', en: 'Deer' },
  { id: 'owl', emoji: '🦉', zh: '枭', en: 'Owl' },
] as const

const FUN_SKILLS_POOL: FurDexSkill[] = [
  {
    name: '歪头杀连拍',
    cost: '🐾🐾',
    damage: '90+',
    desc: '面对毛摄长焦镜头歪头 3 秒，全展返图出片率暴增 200%。',
  },
  {
    name: '毛头缺氧预警',
    cost: '💨',
    damage: '回血',
    desc: '连续出毛 40 分钟后触发毛保召唤，手持小风扇吹风恢复 60 HP。',
  },
  {
    name: '无料暴风投喂',
    cost: '🎁🎁',
    damage: '75',
    desc: '从痛包掏出 58mm 镭射吧唧与交换小卡，瞬间收获 3 位新好友。',
  },
  {
    name: '暗中摇尾暴击',
    cost: '⚡🐾',
    damage: '110',
    desc: '大尾巴不经意扫过全场，令半径 2 米内所有路人同时喊出「好可爱」。',
  },
  {
    name: '精准寻人捞毛',
    cost: '🔍',
    damage: '60',
    desc: '展后 24 小时内凭一只耳朵截图锁定本体社媒账号，返图零失联。',
  },
  {
    name: '赛博墨镜反光',
    cost: '⚡⚡',
    damage: '120',
    desc: '开启舞台霓虹护盾，免疫闪光灯眩晕并触发全场欢呼。',
  },
  {
    name: '冰感背心蓄力',
    cost: '❄️',
    damage: '护盾',
    desc: '在 35°C 夏日兽聚场馆获得「耐热 +40%」buff，续航翻倍。',
  },
  {
    name: '大毛爪抱抱杀',
    cost: '💕🐾',
    damage: '100',
    desc: '张开双臂发出合法贴贴邀请，治愈对手一周的加班疲劳。',
  },
]

// A fresh editor must not reuse a real or sample card ID, contact, or attribution.
export function newCard(zh = true): FurDexCard {
  return {
    id: 'card-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
    cardNo: 'MY-001',
    name: zh ? '我的兽设' : 'My character',
    title: '', species: '', element: 'frost', rarity: 'UR', hp: 100,
    artPresetKey: 'procedural', accentColor: '#38BDF8',
    stats: { fluff: 75, photogenic: 70, social: 50, stamina: 65, boopability: 90, chaos: 40 },
    skills: [
      { name: zh ? '挥爪打招呼' : 'Wave hello', cost: '🐾', damage: '20', desc: '' },
      { name: zh ? '镜头捕捉' : 'Camera ready', cost: '📷', damage: '50', desc: '' },
    ],
    flavorText: '', maker: '', photographer: '', socialHandle: '', conTag: '',
  }
}

export const STARTER_CARDS: FurDexCard[] = [
  {
    id: 'starter-arctic-fox',
    cardNo: 'FD-001',
    name: '白茶狐 · 雪境极光',
    title: '中庭返图收割机',
    species: '极地北极狐 / Arctic Fox',
    element: 'frost',
    rarity: 'UR',
    hp: 280,
    artPresetKey: 'demo-fox',
    accentColor: '#38BDF8',
    stats: { fluff: 96, photogenic: 94, social: 82, stamina: 76, boopability: 98, chaos: 65 },
    skills: [
      {
        name: '极光歪头杀',
        cost: '❄️🐾',
        damage: '110',
        desc: '对着单反镜头精准眨眼，使对方快门连拍触发 30 张且张张能当封面。',
      },
      {
        name: '冰蓝围巾结界',
        cost: '❄️❄️🐾',
        damage: '150',
        desc: '自带冷气场，在拥挤兽展中庭保持毛流蓬松度 100%。',
      },
    ],
    flavorText: '“只要毛梳带够、风扇满电，我就能在兽展中庭从早拍到闭馆！”',
    maker: '雪境毛装工坊',
    photographer: '@灵汐毛摄',
    socialHandle: '小红书 @白茶狐 · QQ 100238xx',
    conTag: '极兽聚 2026',
  },
  {
    id: 'starter-shiba-wolf',
    cardNo: 'FD-002',
    name: '炽焰柴狼 · 社牛先锋',
    title: '无料交换永动机',
    species: '赤柴 × 灰狼 / Shiba Wolf',
    element: 'flame',
    rarity: 'SSR',
    hp: 260,
    artPresetKey: 'demo-shiba',
    accentColor: '#F59E0B',
    stats: { fluff: 88, photogenic: 90, social: 99, stamina: 86, boopability: 92, chaos: 95 },
    skills: [
      {
        name: '大合照 C 位瞬移',
        cost: '🔥🐾',
        damage: '95',
        desc: '听见「来拍大合照啦」瞬间加速冲刺，永远占领最显眼机位。',
      },
      {
        name: '痛包无料连射',
        cost: '🔥🔥',
        damage: '130',
        desc: '连续派发 10 枚 58mm 吧唧，全场好感度 +50。',
      },
    ],
    flavorText: '“别问我热不热，问就是看见镜头还能再蹦三下！”',
    maker: '赤焰手作屋',
    photographer: '@星野毛摄',
    socialHandle: 'B站 @炽焰柴狼',
    conTag: '冬兽聚 2026',
  },
  {
    id: 'starter-snow-leopard',
    cardNo: 'FD-003',
    name: '星云雪豹 · 霓虹夜巡',
    title: '超长尾巴守护者',
    species: '霓虹雪豹 / Cyber Snow Leopard',
    element: 'cyber',
    rarity: 'CYBER',
    hp: 310,
    artPresetKey: 'demo-leopard',
    accentColor: '#22D3EE',
    stats: { fluff: 95, photogenic: 97, social: 78, stamina: 84, boopability: 91, chaos: 74 },
    skills: [
      {
        name: '巨尾横扫警戒',
        cost: '⚡🐾',
        damage: '105',
        desc: '抱起 1.5 米蓬松大尾巴防止踩踏，同时对路过毛毛造成心动暴击。',
      },
      {
        name: '夜景补光折射',
        cost: '⚡⚡⚡',
        damage: '170',
        desc: '在城市霓虹外景中自带赛博轮廓光，原片直出堪比大片。',
      },
    ],
    flavorText: '“我的尾巴比我先拐过走廊拐角，记得小心脚下哦。”',
    maker: '星云造物局',
    photographer: '@灵汐毛摄',
    socialHandle: '微博 @星云雪豹',
    conTag: '你好兽聚 2026',
  },
]

export function resolveCardArtUrl(card: FurDexCard, baseUrl = './'): string | null {
  if (card.artPresetKey === 'custom' && card.customArtUrl) return card.customArtUrl
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  if (card.artPresetKey === 'demo-fox') return `${prefix}demo/DSC_8012.jpg`
  if (card.artPresetKey === 'demo-shiba') return `${prefix}demo/DSC_8019.jpg`
  if (card.artPresetKey === 'demo-leopard') return `${prefix}demo/DSC_8025.jpg`
  if (card.artPresetKey === 'procedural' && card.studioPortrait) {
    return renderStudioPortraitDataUrl(card.studioPortrait) || null
  }
  return null
}

/**
 * Compute aggregate collector combat power (CP) from the 6 RPG stats.
 */
export function computeCombatPower(stats: FurDexStats): number {
  const sum =
    stats.fluff +
    stats.photogenic +
    stats.social +
    stats.stamina +
    stats.boopability +
    stats.chaos
  return Math.round(sum * 5.5)
}

/**
 * Compute SVG polygon points for a 6-axis hexagonal radar chart centered at (cx, cy).
 */
export function computeRadarPolygonPoints(
  stats: FurDexStats,
  cx: number,
  cy: number,
  radius: number,
): string {
  const vals = [
    stats.fluff,
    stats.photogenic,
    stats.social,
    stats.stamina,
    stats.boopability,
    stats.chaos,
  ]
  return vals
    .map((v, idx) => {
      const clamped = Math.max(10, Math.min(100, v)) / 100
      const angle = (-90 + idx * 60) * (Math.PI / 180)
      const x = cx + Math.cos(angle) * radius * clamped
      const y = cy + Math.sin(angle) * radius * clamped
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

/**
 * Hybrid Fursona Gene Fusion Generator: fuse ANY 2 species into a brand-new SSR/UR collectible card!
 */
export function generateHybridCard(speciesIdA: string, speciesIdB: string): FurDexCard {
  const spA = HYBRID_SPECIES_LIST.find((s) => s.id === speciesIdA) ?? HYBRID_SPECIES_LIST[0]
  const spB = HYBRID_SPECIES_LIST.find((s) => s.id === speciesIdB) ?? HYBRID_SPECIES_LIST[2]

  const prefixes = ['星穹', '冰霜', '霓虹', '绯樱', '月影', '琥珀', '极昼', '云岚']
  const titles = ['兽聚人气王', '闪光灯焦点', '毛茸茸奇迹', '暗夜巡游者', '无料收藏家', '返图神话']
  const rarities: CardRarity[] = ['UR', 'SSR', 'CYBER', 'PASTEL', 'OBSIDIAN']
  const elements: CardElement[] = ['frost', 'flame', 'cyber', 'sakura', 'lunar', 'forest']

  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]
  const randStat = () => 62 + Math.floor(Math.random() * 38)

  const rarity = pick(rarities)
  const element = pick(elements)
  const prefix = pick(prefixes)
  const hybridZh = spA.id === spB.id ? `纯血${spA.zh}` : `${spA.zh}${spB.zh}`
  const hybridEn = spA.id === spB.id ? spA.en : `${spA.en} × ${spB.en}`

  const shuffledSkills = [...FUN_SKILLS_POOL].sort(() => Math.random() - 0.5)
  const num = String(100 + Math.floor(Math.random() * 899))

  return {
    id: `hybrid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    cardNo: `FD-${num}`,
    name: `${prefix}${hybridZh}`,
    title: pick(titles),
    species: `${spA.emoji}${spB.emoji} ${hybridZh} / ${hybridEn}`,
    element,
    rarity,
    hp: 220 + Math.floor(Math.random() * 11) * 10,
    artPresetKey: 'procedural',
    accentColor: ELEMENT_META[element].color,
    stats: {
      fluff: randStat(),
      photogenic: randStat(),
      social: randStat(),
      stamina: randStat(),
      boopability: randStat(),
      chaos: randStat(),
    },
    skills: [shuffledSkills[0], shuffledSkills[1]],
    flavorText: `由 ${spA.zh} 与 ${spB.zh} 基因融合诞生的稀有兽设，出没于各大兽聚中庭与返图现场。`,
    maker: '基因实验室直出',
    photographer: '@FurDex 闪卡工坊',
    socialHandle: '@你的社媒账号',
    conTag: '2027 限定融合卡',
  }
}

const STUDIO_THEME: Record<StudioSpecies, { rarity: CardRarity; element: CardElement }> = {
  dragon: { rarity: 'AURORA', element: 'frost' },
  fox: { rarity: 'SSR', element: 'flame' },
  bunny: { rarity: 'PASTEL', element: 'sakura' },
  shiba: { rarity: 'SSR', element: 'flame' },
  snowleopard: { rarity: 'CYBER', element: 'frost' },
  redpanda: { rarity: 'WAFU', element: 'forest' },
}

export function decodeStudioCardFromToken(token: string, zh = true): FurDexCard | null {
  try {
    if (!token || token.length > 1024) return null
    const obj = JSON.parse(fromBase64Url(token.trim()))
    const studioPortrait = parseStudioPortrait({
      species: obj?.sp,
      expression: obj?.ex,
      colors: obj?.c,
    })
    if (!studioPortrait) return null
    const rawName =
      typeof obj?.n === 'string'
        ? obj.n.replace(/[<>&"'\u0000-\u001f]/g, '').trim().slice(0, 14)
        : ''
    const spLabel = STUDIO_SPECIES_LABEL[studioPortrait.species]
    const theme = STUDIO_THEME[studioPortrait.species]
    const base = newCard(zh)
    return {
      ...base,
      name: rawName || base.name,
      title: zh ? '兽设联动闪卡' : 'Fursona Studio',
      species: `${spLabel.zh} / ${spLabel.en}`,
      rarity: theme.rarity,
      element: theme.element,
      hp: 240,
      accentColor: studioPortrait.colors[0],
      artPresetKey: 'procedural',
      studioPortrait,
    }
  } catch {
    return null
  }
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4)
  const bin = atob(padded)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

/**
 * Encode card data into a URL-safe token (stripping ephemeral local blob: URLs safely).
 */
export function encodeCardToToken(card: FurDexCard): string {
  const shareable: FurDexCard = {
    ...card,
    artPresetKey: card.artPresetKey === 'custom' ? 'procedural' : card.artPresetKey,
    customArtUrl: undefined,
  }
  return toBase64Url(JSON.stringify(shareable))
}

export function decodeCardFromToken(token: string): FurDexCard | null {
  try {
    if (!token || token.length > 6000) return null
    return readCard(JSON.parse(fromBase64Url(token.trim())))
  } catch {
    return null
  }
}

export function buildCardShareUrl(baseUrl: string, card: FurDexCard, viewOnly = true): string {
  const u = new URL(baseUrl)
  if (viewOnly) u.searchParams.set('view', '1')
  else u.searchParams.delete('view')
  u.hash = `c=${encodeCardToToken(card)}`
  return u.toString()
}

export function serializeBinderJson(cards: FurDexCard[]): string {
  const clean = cards.map((c) => ({
    ...c,
    artPresetKey: c.artPresetKey === 'custom' ? 'procedural' : c.artPresetKey,
    customArtUrl: undefined,
  }))
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), cards: clean }, null, 2)
}

// Reconstruct only known fields. Public links and text binders never supply image URLs.
export function readCard(value: unknown, fallbackId = 'imported'): FurDexCard | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const data = value as Partial<FurDexCard>
  if (typeof data.name !== 'string') return null
  const base = STARTER_CARDS[0]
  const text = (s: unknown, fallback = '') => typeof s === 'string' ? s : fallback
  const id = text(data.id, fallbackId).trim() || fallbackId
  const stats = { ...base.stats }
  for (const key of Object.keys(stats) as (keyof FurDexStats)[]) {
    const n = data.stats?.[key]
    if (typeof n === 'number' && Number.isFinite(n)) stats[key] = Math.max(0, Math.min(100, Math.round(n)))
  }
  const skill = (idx: number): FurDexSkill => {
    const s = data.skills?.[idx]
    if (!s || typeof s !== 'object') return { ...base.skills[idx] }
    return { name: text(s.name), cost: text(s.cost), damage: text(s.damage), desc: text(s.desc) }
  }
  const key = data.artPresetKey
  const studioPortrait = parseStudioPortrait(data.studioPortrait)
  return {
    id, name: data.name, title: text(data.title), species: text(data.species), cardNo: text(data.cardNo),
    hp: typeof data.hp === 'number' && Number.isFinite(data.hp) ? Math.min(9999, Math.max(0, Math.round(data.hp))) : 100,
    element: data.element && Object.hasOwn(ELEMENT_META, data.element) ? data.element : base.element,
    rarity: data.rarity && Object.hasOwn(RARITY_THEMES, data.rarity) ? data.rarity : base.rarity,
    artPresetKey: key === 'demo-fox' || key === 'demo-shiba' || key === 'demo-leopard' ? key : 'procedural',
    customArtUrl: undefined,
    ...(studioPortrait ? { studioPortrait } : {}),
    accentColor: typeof data.accentColor === 'string' && /^#[a-f0-9]{6}$/i.test(data.accentColor) ? data.accentColor : base.accentColor,
    flavorText: text(data.flavorText), maker: text(data.maker), photographer: text(data.photographer),
    socialHandle: text(data.socialHandle), conTag: text(data.conTag), stats, skills: [skill(0), skill(1)],
  }
}

export function parseBinderJson(raw: string): FurDexCard[] | null {
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.cards) || (parsed.version != null && parsed.version !== 1)) return null
    const cards: FurDexCard[] = []
    const seen = new Set<string>()
    for (const item of parsed.cards) {
      const next = readCard(item, 'imported-' + (cards.length + 1))
      if (!next || seen.has(next.id)) return null
      seen.add(next.id)
      cards.push(next)
    }
    return cards
  } catch {
    return null
  }
}

export function mergeCards(current: FurDexCard[], incoming: FurDexCard[]) {
  const ids = new Set(current.map(c => c.id))
  return [...incoming.filter(c => !ids.has(c.id)), ...current]
}
