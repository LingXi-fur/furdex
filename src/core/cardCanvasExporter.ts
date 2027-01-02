import {
  computeCombatPower,
  ELEMENT_META,
  RARITY_THEMES,
  type FurDexCard,
} from './cardModel'

// Exact 300 DPI standard TCG trading card pixel size (63mm x 88mm)
export const TCG_WIDTH = 744
export const TCG_HEIGHT = 1039

function loadImage(src: string | null): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null)
      return
    }
    const img = new Image()
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2,
) {
  const chars = Array.from(text)
  let line = ''
  let linesDrawn = 0
  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i]
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, y + linesDrawn * lineHeight)
      linesDrawn++
      line = chars[i]
      if (linesDrawn >= maxLines - 1) break
    } else {
      line = test
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, y + linesDrawn * lineHeight, maxWidth)
  }
}

/**
 * Draw the Front Face of a 300 DPI (744x1039px / 63x88mm) FurDex Collector Card onto a Canvas.
 * Optional `holoPhase` (0..1) draws an animated diagonal rainbow prism sweep for WebM video export!
 */
export async function renderCardFrontCanvas(
  card: FurDexCard,
  artSrc: string | null,
  isZh = true,
  holoPhase?: number,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = TCG_WIDTH
  canvas.height = TCG_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  const theme = RARITY_THEMES[card.rarity]
  const elem = ELEMENT_META[card.element]
  const isLight = Boolean(theme.textDark)

  // Outer Metallic Holographic Border
  const borderGrad = ctx.createLinearGradient(0, 0, TCG_WIDTH, TCG_HEIGHT)
  if (card.rarity === 'UR') {
    borderGrad.addColorStop(0, '#38BDF8')
    borderGrad.addColorStop(0.35, '#C084FC')
    borderGrad.addColorStop(0.7, '#F472B6')
    borderGrad.addColorStop(1, '#FBBF24')
  } else if (card.rarity === 'SSR') {
    borderGrad.addColorStop(0, '#FEF08A')
    borderGrad.addColorStop(0.5, '#F59E0B')
    borderGrad.addColorStop(1, '#EA580C')
  } else if (card.rarity === 'CYBER') {
    borderGrad.addColorStop(0, '#22D3EE')
    borderGrad.addColorStop(0.5, '#6366F1')
    borderGrad.addColorStop(1, '#EC4899')
  } else if (card.rarity === 'PASTEL') {
    borderGrad.addColorStop(0, '#FBCFE8')
    borderGrad.addColorStop(0.5, '#C4B5FD')
    borderGrad.addColorStop(1, '#93C5FD')
  } else if (card.rarity === 'MECHA') {
    borderGrad.addColorStop(0, '#A3E635')
    borderGrad.addColorStop(0.5, '#22D3EE')
    borderGrad.addColorStop(1, '#84CC16')
  } else if (card.rarity === 'WAFU') {
    borderGrad.addColorStop(0, '#FCA5A5')
    borderGrad.addColorStop(0.5, '#DC2626')
    borderGrad.addColorStop(1, '#F59E0B')
  } else if (card.rarity === 'AURORA') {
    borderGrad.addColorStop(0, '#67E8F9')
    borderGrad.addColorStop(0.5, '#34D399')
    borderGrad.addColorStop(1, '#818CF8')
  } else {
    borderGrad.addColorStop(0, '#E7E5E4')
    borderGrad.addColorStop(0.5, '#D97706')
    borderGrad.addColorStop(1, '#FDE68A')
  }

  ctx.fillStyle = borderGrad
  ctx.beginPath()
  ctx.roundRect(0, 0, TCG_WIDTH, TCG_HEIGHT, 36)
  ctx.fill()

  // Inner Card Surface
  const pad = 20
  ctx.fillStyle = theme.surfaceHex
  ctx.beginPath()
  ctx.roundRect(pad, pad, TCG_WIDTH - pad * 2, TCG_HEIGHT - pad * 2, 24)
  ctx.fill()

  // Top Header: Rarity + Name + HP
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.accentHex
  ctx.beginPath()
  ctx.roundRect(42, 42, 174, 34, 17)
  ctx.fill()
  ctx.fillStyle = '#09090B'
  ctx.font = '800 17px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textAlign = 'center'
  ctx.fillText(card.rarity === 'OBSIDIAN' ? 'OBSIDIAN' : `${card.rarity} · HOLO`, 42 + 87, 60)

  ctx.textAlign = 'right'
  ctx.fillStyle = isLight ? '#18181B' : '#FFFFFF'
  ctx.font = '800 34px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(`${elem.emoji} HP ${card.hp}`, TCG_WIDTH - 44, 62)

  ctx.textAlign = 'left'
  ctx.fillStyle = isLight ? '#18181B' : '#FFFFFF'
  ctx.font = '800 36px system-ui, -apple-system, "PingFang SC", sans-serif'
  ctx.fillText(card.name, 42, 112, TCG_WIDTH - 84)

  ctx.fillStyle = isLight ? '#57534E' : '#A1A1AA'
  ctx.font = '600 19px system-ui, -apple-system, "PingFang SC", sans-serif'
  ctx.fillText(`${card.title}  ·  ${card.species}`, 42, 146, TCG_WIDTH - 84)

  // Artwork Window
  const artX = 42
  const artY = 172
  const artW = TCG_WIDTH - 84
  const artH = 428
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(artX, artY, artW, artH, 20)
  ctx.clip()

  const img = await loadImage(artSrc)
  if (img) {
    const scale = Math.max(artW / img.naturalWidth, artH / img.naturalHeight)
    const dw = img.naturalWidth * scale
    const dh = img.naturalHeight * scale
    ctx.drawImage(img, artX + (artW - dw) / 2, artY + (artH - dh) / 2, dw, dh)
  } else {
    // Procedural glowing emblem artwork when no custom photo
    const bg = ctx.createRadialGradient(
      artX + artW / 2,
      artY + artH / 2,
      20,
      artX + artW / 2,
      artY + artH / 2,
      360,
    )
    bg.addColorStop(0, elem.color)
    bg.addColorStop(1, '#09090B')
    ctx.fillStyle = bg
    ctx.fillRect(artX, artY, artW, artH)

    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(artX + artW / 2, artY + artH / 2, 132, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(artX + artW / 2, artY + artH / 2, 92, 0, Math.PI * 2)
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.font = '900 116px system-ui, sans-serif'
    ctx.fillText(elem.emoji, artX + artW / 2, artY + artH / 2 + 8)
  }
  ctx.restore()

  // Art frame border
  ctx.strokeStyle = borderGrad
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(artX, artY, artW, artH, 20)
  ctx.stroke()

  // Skill Blocks
  const skillStartY = 624
  card.skills.forEach((sk, idx) => {
    const sy = skillStartY + idx * 124
    ctx.fillStyle = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.06)'
    ctx.strokeStyle = isLight ? 'rgba(236,72,153,0.25)' : 'rgba(255,255,255,0.12)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(42, sy, TCG_WIDTH - 84, 110, 16)
    ctx.fill()
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = theme.accentHex
    ctx.font = '800 20px system-ui, sans-serif'
    ctx.fillText(sk.cost, 60, sy + 32)

    ctx.fillStyle = isLight ? '#18181B' : '#FFFFFF'
    ctx.font = '800 24px system-ui, -apple-system, "PingFang SC", sans-serif'
    ctx.fillText(sk.name, 142, sy + 32, 420)

    ctx.textAlign = 'right'
    ctx.fillStyle = theme.accentHex
    ctx.font = '900 26px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(sk.damage, TCG_WIDTH - 62, sy + 32)

    ctx.textAlign = 'left'
    ctx.fillStyle = isLight ? '#57534E' : '#D4D4D8'
    ctx.font = '500 17px system-ui, -apple-system, "PingFang SC", sans-serif'
    drawWrappedText(ctx, sk.desc, 60, sy + 68, TCG_WIDTH - 124, 24, 2)
  })

  // Flavor Text & Credits Footer
  ctx.textAlign = 'left'
  ctx.fillStyle = isLight ? '#78716C' : '#A1A1AA'
  ctx.font = 'italic 500 17px system-ui, -apple-system, "PingFang SC", sans-serif'
  drawWrappedText(ctx, card.flavorText, 44, 898, TCG_WIDTH - 88, 24, 2)

  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(42, 956)
  ctx.lineTo(TCG_WIDTH - 42, 956)
  ctx.stroke()

  ctx.fillStyle = isLight ? '#57534E' : '#A1A1AA'
  ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textAlign = 'left'
  ctx.fillText([card.cardNo, card.conTag].filter(Boolean).join(' · '), 44, 984)

  ctx.textAlign = 'right'
  ctx.fillText(
    card.maker ? `${isZh ? '装师' : 'Maker'} ${card.maker} · FurDex` : 'FurDex',
    TCG_WIDTH - 44,
    984,
  )

  // Optional animated holographic prism sweep overlay (for WebM video recording!)
  if (typeof holoPhase === 'number') {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(0, 0, TCG_WIDTH, TCG_HEIGHT, 36)
    ctx.clip()

    const sweepX = -TCG_WIDTH * 0.6 + holoPhase * TCG_WIDTH * 2.2
    const holoGrad = ctx.createLinearGradient(sweepX, 0, sweepX + 280, TCG_HEIGHT * 0.7)
    holoGrad.addColorStop(0, 'rgba(255,255,255,0)')
    holoGrad.addColorStop(0.25, 'rgba(56,189,248,0.22)')
    holoGrad.addColorStop(0.5, 'rgba(255,255,255,0.38)')
    holoGrad.addColorStop(0.75, 'rgba(244,114,182,0.22)')
    holoGrad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = holoGrad
    ctx.fillRect(0, 0, TCG_WIDTH, TCG_HEIGHT)

    // Twinkling stars along sweep
    for (let i = 0; i < 8; i++) {
      const sx = ((i * 137 + holoPhase * 320) % (TCG_WIDTH - 80)) + 40
      const sy = ((i * 193) % (TCG_HEIGHT - 120)) + 60
      const alpha = Math.max(0, Math.sin((holoPhase * 4 + i) * Math.PI)) * 0.85
      if (alpha > 0.1) {
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
        ctx.beginPath()
        ctx.arc(sx, sy, 4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  return canvas
}

/**
 * Draw the Back Face of the 300 DPI Trading Card (6-Axis Hexagonal Radar + Social Profile).
 */
export function renderCardBackCanvas(card: FurDexCard, isZh = true): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = TCG_WIDTH
  canvas.height = TCG_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  const theme = RARITY_THEMES[card.rarity]
  const isLight = Boolean(theme.textDark)

  ctx.fillStyle = theme.accentHex
  ctx.beginPath()
  ctx.roundRect(0, 0, TCG_WIDTH, TCG_HEIGHT, 36)
  ctx.fill()

  ctx.fillStyle = theme.surfaceHex
  ctx.beginPath()
  ctx.roundRect(20, 20, TCG_WIDTH - 40, TCG_HEIGHT - 40, 24)
  ctx.fill()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.accentHex
  ctx.font = '800 22px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(`FURDEX PROFILE · ${card.cardNo}`, TCG_WIDTH / 2, 74)

  ctx.fillStyle = isLight ? '#18181B' : '#FFFFFF'
  ctx.font = '800 38px system-ui, -apple-system, "PingFang SC", sans-serif'
  ctx.fillText(card.name, TCG_WIDTH / 2, 126, TCG_WIDTH - 96)

  ctx.fillStyle = theme.accentHex
  ctx.font = '900 26px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(`CP ${computeCombatPower(card.stats)}`, TCG_WIDTH / 2, 174)

  // Draw 6-Axis Radar Chart
  const cx = TCG_WIDTH / 2
  const cy = 430
  const maxR = 175
  const statEntries = [
    { label: isZh ? '毛茸茸度' : 'Fluff', val: card.stats.fluff },
    { label: isZh ? '出片率' : 'Photo', val: card.stats.photogenic },
    { label: isZh ? '社牛值' : 'Social', val: card.stats.social },
    { label: isZh ? '耐热体力' : 'Stamina', val: card.stats.stamina },
    { label: isZh ? '好rua度' : 'Boop', val: card.stats.boopability },
    { label: isZh ? '整活指数' : 'Chaos', val: card.stats.chaos },
  ]

  // Concentric rings
  ;[0.33, 0.66, 1].forEach((ratio) => {
    ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.16)'
    ctx.lineWidth = 2
    ctx.beginPath()
    statEntries.forEach((_, idx) => {
      const a = (-90 + idx * 60) * (Math.PI / 180)
      const x = cx + Math.cos(a) * maxR * ratio
      const y = cy + Math.sin(a) * maxR * ratio
      if (idx === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.stroke()
  })

  // Filled data polygon
  ctx.fillStyle = `${theme.accentHex}44`
  ctx.strokeStyle = theme.accentHex
  ctx.lineWidth = 4
  ctx.beginPath()
  statEntries.forEach((s, idx) => {
    const a = (-90 + idx * 60) * (Math.PI / 180)
    const r = (Math.max(10, Math.min(100, s.val)) / 100) * maxR
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    if (idx === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Axis labels
  ctx.fillStyle = isLight ? '#18181B' : '#E4E4E7'
  ctx.font = '700 20px system-ui, -apple-system, "PingFang SC", sans-serif'
  statEntries.forEach((s, idx) => {
    const a = (-90 + idx * 60) * (Math.PI / 180)
    const lx = cx + Math.cos(a) * (maxR + 42)
    const ly = cy + Math.sin(a) * (maxR + 34)
    ctx.fillText(`${s.label} ${s.val}`, lx, ly)
  })

  // Creator & Social Info Card
  ctx.fillStyle = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.06)'
  ctx.beginPath()
  ctx.roundRect(56, 680, TCG_WIDTH - 112, 240, 20)
  ctx.fill()

  ctx.textAlign = 'left'
  const rows = [
    [isZh ? '🐾 物种设定' : '🐾 Species', card.species],
    [isZh ? '🧵 兽装装师' : '🧵 Maker', card.maker || '-'],
    [isZh ? '📸 摄影返图' : '📸 Photo', card.photographer || '-'],
    [isZh ? '🔗 社媒认领' : '🔗 Social', card.socialHandle || '-'],
  ]
  rows.forEach(([k, v], i) => {
    const ry = 724 + i * 50
    ctx.fillStyle = theme.accentHex
    ctx.font = '800 20px system-ui, -apple-system, "PingFang SC", sans-serif'
    ctx.fillText(k, 84, ry)
    ctx.fillStyle = isLight ? '#18181B' : '#F4F4F5'
    ctx.font = '600 20px system-ui, -apple-system, "PingFang SC", sans-serif'
    ctx.fillText(v, 236, ry, 420)
  })

  ctx.textAlign = 'center'
  ctx.fillStyle = isLight ? '#78716C' : '#71717A'
  ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('FurDex · 63×88mm 300DPI Collector Card · lingxi-fur.github.io/furdex', cx, 976)

  return canvas
}

/**
 * Record a smooth 3-second animated rainbow-holo-sweep WebM video directly in the browser!
 */
export async function recordHoloSweepWebm(
  card: FurDexCard,
  artSrc: string | null,
  isZh = true,
  onProgress?: (pct: number) => void,
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder API not supported in this browser')
  }

  // Render static base card once for buttery-smooth frame compositing
  const baseCard = await renderCardFrontCanvas(card, artSrc, isZh)
  const stage = document.createElement('canvas')
  stage.width = 720
  stage.height = 960
  const ctx = stage.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  const stream = stage.captureStream(30)
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm'
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_500_000 })
  const chunks: BlobPart[] = []
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data)
  }

  const finished = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime }))
  })

  recorder.start()
  const totalFrames = 75 // 2.5 seconds @ 30fps
  const cardW = 540
  const cardH = Math.round((cardW * TCG_HEIGHT) / TCG_WIDTH)

  for (let f = 0; f < totalFrames; f++) {
    const t = f / (totalFrames - 1)
    const swing = Math.sin(t * Math.PI * 2) // smooth -1..1 sway

    // Velvet dark backdrop
    const bg = ctx.createRadialGradient(360, 480, 40, 360, 480, 520)
    bg.addColorStop(0, '#1E1B4B')
    bg.addColorStop(1, '#09090B')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, stage.width, stage.height)

    // Subtle pseudo-3D horizontal foreshortening & floating tilt
    ctx.save()
    ctx.translate(stage.width / 2, stage.height / 2 + Math.sin(t * Math.PI * 2) * 8)
    ctx.rotate(swing * 0.04)
    ctx.scale(1 - Math.abs(swing) * 0.06, 1)

    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
    ctx.shadowBlur = 32
    ctx.shadowOffsetY = 18
    ctx.drawImage(baseCard, -cardW / 2, -cardH / 2, cardW, cardH)
    ctx.shadowColor = 'transparent'

    // Sweeping diagonal rainbow foil light
    ctx.beginPath()
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 26)
    ctx.clip()
    const sweep = -cardW + t * cardW * 2.4
    const grad = ctx.createLinearGradient(sweep, -cardH / 2, sweep + 210, cardH / 2)
    grad.addColorStop(0, 'rgba(255,255,255,0)')
    grad.addColorStop(0.28, 'rgba(56,189,248,0.24)')
    grad.addColorStop(0.5, 'rgba(255,255,255,0.44)')
    grad.addColorStop(0.72, 'rgba(244,114,182,0.24)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH)
    ctx.restore()

    onProgress?.(Math.round(((f + 1) / totalFrames) * 100))
    await new Promise((r) => setTimeout(r, 33))
  }

  recorder.stop()
  return finished
}

// Exact A4 dimensions at 300 DPI (210mm x 297mm)
export const A4_300DPI_W = 2480
export const A4_300DPI_H = 3508

export interface NineUpSlot {
  index: number
  row: number
  col: number
  x: number
  y: number
  w: number
  h: number
}

/**
 * Compute exact centered 3x3 (9-up) TCG card coordinates on an A4 300 DPI sheet.
 * When `mirrorForDuplexBack` is true, columns swap (col 0 <-> col 2) so double-sided long-edge printing aligns pixel-for-pixel!
 */
export function computeA4NineUpSlots(mirrorForDuplexBack = false): NineUpSlot[] {
  const gap = 14
  const totalW = TCG_WIDTH * 3 + gap * 2
  const totalH = TCG_HEIGHT * 3 + gap * 2
  const startX = Math.floor((A4_300DPI_W - totalW) / 2)
  const startY = Math.floor((A4_300DPI_H - totalH) / 2)

  const slots: NineUpSlot[] = []
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3)
    const rawCol = i % 3
    const col = mirrorForDuplexBack ? 2 - rawCol : rawCol
    slots.push({
      index: i,
      row,
      col,
      x: startX + col * (TCG_WIDTH + gap),
      y: startY + row * (TCG_HEIGHT + gap),
      w: TCG_WIDTH,
      h: TCG_HEIGHT,
    })
  }
  return slots
}

/**
 * Render a 300 DPI A4 9-Up Print-Ready Sheet (Front or Mirrored Duplex Back) with precision crop marks!
 */
export async function renderA4NineUpSheetCanvas(
  cards: FurDexCard[],
  resolveArt: (c: FurDexCard) => string | null,
  side: 'front' | 'back',
  isZh = true,
): Promise<HTMLCanvasElement> {
  const sheet = document.createElement('canvas')
  sheet.width = A4_300DPI_W
  sheet.height = A4_300DPI_H
  const ctx = sheet.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, A4_300DPI_W, A4_300DPI_H)

  const slots = computeA4NineUpSlots(side === 'back')
  // Reuse repeats of one card, release each unique raster as soon as it is drawn.
  let previous: FurDexCard | undefined
  let cached: HTMLCanvasElement | undefined

  for (let i = 0; i < Math.min(9, cards.length); i++) {
    const c = cards[i]
    if (previous !== c || !cached) {
      if (cached) cached.width = cached.height = 1
      cached = side === 'front'
        ? await renderCardFrontCanvas(c, resolveArt(c), isZh)
        : renderCardBackCanvas(c, isZh)
      previous = c
    }
    const rendered = cached
    const slot = slots[i]
    ctx.drawImage(rendered, slot.x, slot.y, slot.w, slot.h)

    // Subtle crisp corner crop marks around each card slot
    ctx.strokeStyle = '#52525B'
    ctx.lineWidth = 2
    const m = 18
    const corners: Array<[number, number, number, number]> = [
      [slot.x, slot.y, -1, -1],
      [slot.x + slot.w, slot.y, 1, -1],
      [slot.x, slot.y + slot.h, -1, 1],
      [slot.x + slot.w, slot.y + slot.h, 1, 1],
    ]
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath()
      ctx.moveTo(cx + dx * 4, cy)
      ctx.lineTo(cx + dx * m, cy)
      ctx.moveTo(cx, cy + dy * 4)
      ctx.lineTo(cx, cy + dy * m)
      ctx.stroke()
    }
  }

  // Helpful print-shop footer strip
  ctx.fillStyle = '#52525B'
  ctx.font = '700 24px system-ui, -apple-system, "PingFang SC", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const label =
    side === 'front'
      ? isZh
        ? '🐾 FurDex A4 300DPI 实体闪卡 9 宫格 · 正面（100% 实际尺寸打印，建议 300g 铜版纸 / 镭射冷裱膜）'
        : 'FurDex A4 300DPI 9-Up Print Sheet · FRONT (Print at 100% Actual Size, 63×88mm)'
      : isZh
        ? '🐾 FurDex A4 300DPI 实体闪卡 9 宫格 · 背面（已左右镜像对位，请选双面长边翻转 100% 打印）'
        : 'FurDex A4 300DPI 9-Up Print Sheet · BACK (Horizontally mirrored for Duplex Long-Edge Print)'
  if (cached) cached.width = cached.height = 1
  ctx.fillText(label, A4_300DPI_W / 2, A4_300DPI_H - 62)

  return sheet
}
