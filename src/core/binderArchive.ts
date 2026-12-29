import { parseBinderJson, readCard, type FurDexCard } from './cardModel'

export const MAX_FILE = 16 * 1024 * 1024
const MAX_IMAGE = 3 * 1024 * 1024
const EDGE = 1440
const imageData = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_IMAGE &&
  /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(value)

function loadPicture(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('image'))
    img.src = url
  })
}

// Rasterize locally to avoid keeping the original file or its camera metadata.
export async function prepareArt(file: File): Promise<string> {
  if (file.size > 25 * 1024 * 1024 || !/^image\/(png|jpeg|webp|avif|gif)$/.test(file.type)) throw new Error('type')
  const url = URL.createObjectURL(file)
  const canvas = document.createElement('canvas')
  try {
    const img = await loadPicture(url)
    const width = img.naturalWidth
    const height = img.naturalHeight
    if (!width || !height || width * height > 50_000_000) throw new Error('dimensions')
    const scale = Math.min(1, EDGE / Math.max(width, height))
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/webp', .91)
    if (!imageData(data)) throw new Error('large')
    return data
  } finally {
    URL.revokeObjectURL(url)
    canvas.width = canvas.height = 1
  }
}

export function buildArchive(cards: FurDexCard[]): string {
  if (!cards.length || cards.length > 500) throw new Error('size')
  const rows: string[] = []
  let length = 0
  for (const card of cards) {
    const art = card.artPresetKey === 'custom' ? card.customArtUrl : undefined
    if (card.artPresetKey === 'custom' && !imageData(art)) throw new Error('image')
    const row = JSON.stringify({ ...readCard(card), art })
    length += row.length
    if (length > MAX_FILE) throw new Error('size')
    rows.push(row)
  }
  const raw = '{"version":2,"format":"furdex","cards":[' + rows.join(',') + ']}'
  if (new Blob([raw]).size > MAX_FILE) throw new Error('size')
  return raw
}

export async function openArchive(raw: string): Promise<FurDexCard[]> {
  if (raw.length > MAX_FILE) throw new Error('size')
  const file = JSON.parse(raw)
  if (!Array.isArray(file?.cards) || !file.cards.length || file.cards.length > 500) throw new Error('size')
  if (file.version === 1 || file.version == null) {
    const legacy = parseBinderJson(raw)
    if (!legacy?.length) throw new Error('invalid')
    return legacy
  }
  if (file.version !== 2 || file.format !== 'furdex') throw new Error('version')
  const cards: FurDexCard[] = []
  const ids = new Set<string>()
  for (const row of file.cards) {
    const card = readCard(row)
    if (!card || ids.has(card.id)) throw new Error('invalid')
    ids.add(card.id)
    if (row.art != null) {
      if (!imageData(row.art)) throw new Error('image')
      const img = await loadPicture(row.art)
      if (!img.naturalWidth || !img.naturalHeight || Math.max(img.naturalWidth, img.naturalHeight) > EDGE) throw new Error('dimensions')
      card.artPresetKey = 'custom'
      card.customArtUrl = row.art
    }
    cards.push(card)
  }
  return cards
}
