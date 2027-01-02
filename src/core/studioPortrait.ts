export type StudioSpecies = 'dragon' | 'fox' | 'bunny' | 'shiba' | 'snowleopard' | 'redpanda'
export type StudioExpression = 'auto' | 'smile' | 'blep' | 'surprise' | 'grin' | 'pout'

export interface StudioPortraitSpec {
  species: StudioSpecies
  expression: StudioExpression
  colors: [string, string, string, string, string] // [primary, secondary, leftEye, rightEye, accent]
}

const VALID_SPECIES = new Set<StudioSpecies>([
  'dragon',
  'fox',
  'bunny',
  'shiba',
  'snowleopard',
  'redpanda',
])

const VALID_EXPRESSIONS = new Set<StudioExpression>([
  'auto',
  'smile',
  'blep',
  'surprise',
  'grin',
  'pout',
])

const EARS: Record<StudioSpecies, string> = {
  snowleopard: 'M95 111C47 64 89 8 137 64L131 95Z',
  redpanda: 'M103 111C76 102 58 74 75 43Q111 39 137 75Z',
  fox: 'M96 119Q67 74 87 26Q113 34 139 73Z',
  bunny: 'M102 120Q48 66 82 15Q133 33 129 79Z',
  shiba: 'M95 109Q76 80 97 45Q121 54 137 85Z',
  dragon: 'M107 127Q65 115 60 75L83 78L70 54Q115 56 126 88Z',
}

const MOUTHS: Record<StudioSpecies | Exclude<StudioExpression, 'auto'>, string> = {
  smile: 'M142 154Q165 178 188 154',
  blep: 'M147 155Q165 161 183 155M156 158V166Q165 180 174 166V158Z',
  surprise: 'M155 162A10 11 0 1 0 175 162A10 11 0 1 0 155 162',
  grin: 'M139 154Q165 168 191 154Q165 188 139 154ZM150 160L156 169L160 161',
  pout: 'M151 162Q165 151 179 162',
  snowleopard: 'M141 152Q154 165 165 153Q176 165 189 152M148 157L154 165L157 158Z',
  redpanda: 'M143 154Q165 168 187 154Q182 171 165 171Q148 171 143 154Z',
  dragon: 'M142 156Q164 183 188 155Q163 163 142 156Z',
  bunny: 'M165 151Q161 165 150 160M165 151Q170 165 179 160',
  fox: 'M140 154Q168 172 189 149Q171 161 165 159Q152 160 140 154Z',
  shiba: 'M146 156Q165 164 184 156Q183 171 165 173Q148 171 146 156Z',
}

export const STUDIO_SPECIES_LABEL: Record<StudioSpecies, { zh: string; en: string }> = {
  dragon: { zh: '龙', en: 'Dragon' },
  fox: { zh: '狐', en: 'Fox' },
  bunny: { zh: '兔', en: 'Bunny' },
  shiba: { zh: '柴犬', en: 'Shiba' },
  snowleopard: { zh: '雪豹', en: 'Snow Leopard' },
  redpanda: { zh: '小熊猫', en: 'Red Panda' },
}

function isHex(v: unknown): v is string {
  return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
}

export function parseStudioPortrait(value: unknown): StudioPortraitSpec | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const v = value as Partial<StudioPortraitSpec>
  if (!v.species || !VALID_SPECIES.has(v.species)) return null
  const expression: StudioExpression =
    v.expression && VALID_EXPRESSIONS.has(v.expression) ? v.expression : 'auto'
  if (!Array.isArray(v.colors) || v.colors.length !== 5 || !v.colors.every(isHex)) return null
  return {
    species: v.species,
    expression,
    colors: v.colors.map((c) => c.toUpperCase()) as [string, string, string, string, string],
  }
}

/**
 * Pure, XSS-safe vector SVG portrait data URL (all dynamic tokens strictly allowlist/hex-validated).
 */
export function renderStudioPortraitDataUrl(spec: StudioPortraitSpec): string {
  const safe = parseStudioPortrait(spec)
  if (!safe) return ''
  const [p, s, l, r, a] = safe.colors
  const sp = safe.species
  const mouthKey = safe.expression === 'auto' ? sp : safe.expression
  const mouthFill = mouthKey === 'smile' || mouthKey === 'pout' || mouthKey === 'bunny' ? 'none' : a
  const horns =
    sp === 'dragon'
      ? `<g fill="${s}" stroke="#10343E" stroke-width="4"><path d="M112 85Q83 56 106 23Q115 54 145 59M218 85Q247 56 224 23Q215 54 185 59"/></g>`
      : ''
  const spots =
    sp === 'snowleopard'
      ? `<g fill="#24404D"><circle cx="140" cy="83" r="5"/><circle cx="160" cy="74" r="5"/><circle cx="187" cy="80" r="6"/><circle cx="106" cy="128" r="4"/><circle cx="222" cy="128" r="4"/></g>`
      : ''
  const mask =
    sp === 'redpanda'
      ? `<g fill="${s}"><path d="M98 116Q114 76 149 100Q125 99 98 116M231 116Q216 76 181 100Q207 99 231 116"/></g>`
      : ''

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 229" width="660" height="458">` +
    `<defs><radialGradient id="bg" cx="50%" cy="46%" r="65%"><stop offset="0%" stop-color="${p}" stop-opacity="0.34"/><stop offset="68%" stop-color="#0B222E"/><stop offset="100%" stop-color="#090D16"/></radialGradient></defs>` +
    `<rect width="330" height="229" fill="url(#bg)"/>` +
    `<path fill="none" stroke="${p}" stroke-opacity="0.28" stroke-width="1.4" d="M10 211Q165 132 320 211M-5 71q79 45 148 5t207-45"/>` +
    `<circle fill="#12313B" fill-opacity="0.72" cx="165" cy="121" r="103"/><circle fill="#183F4B" fill-opacity="0.65" cx="165" cy="122" r="89"/>` +
    `<g fill="${p}" fill-opacity="0.65"><path d="M57 71l3 9 7 3-7 3-3 8-3-8-8-3 8-3zm222 61l4 10 8 3-8 3-4 11-3-11-8-3 8-3z"/><circle cx="268" cy="65" r="3"/><circle cx="58" cy="161" r="3"/></g>` +
    `<g stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M91 229q4-77 73-78t74 78" fill="${p}"/>` +
    `<path d="M124 229q5-64 40-66t43 66" fill="${s}"/>` +
    horns +
    `<g fill="${p}" stroke="#10343E" stroke-width="4"><path id="ear1" d="${EARS[sp]}"/><path d="${EARS[sp]}" transform="translate(330 0) scale(-1 1)"/></g>` +
    `<path fill="${p}" stroke="#10343E" stroke-width="4" d="M91 120Q94 61 145 59L136 44L167 53L191 43L187 60Q234 67 240 120L251 137L235 142L245 154Q198 194 165 187Q126 193 85 154L96 143L78 137Z"/>` +
    `<path fill="${s}" d="M90 154Q116 148 126 130Q145 130 164 144Q182 130 203 129Q215 149 240 154Q164 217 90 154"/>` +
    `<g fill="${s}"><ellipse cx="131" cy="116" rx="17" ry="21"/><ellipse cx="200" cy="116" rx="17" ry="21"/></g>` +
    `<ellipse cx="135" cy="117" rx="13" ry="18" fill="${l}"/><ellipse cx="196" cy="117" rx="13" ry="18" fill="${r}"/>` +
    `<g fill="#0D3442"><ellipse cx="136" cy="116" rx="7" ry="13"/><ellipse cx="195" cy="116" rx="7" ry="13"/><path d="M154 143Q165 138 176 143Q164 159 154 143Z"/></g>` +
    `<g fill="#FFFFFF"><circle cx="131" cy="108" r="4"/><circle cx="191" cy="108" r="4"/></g>` +
    spots +
    mask +
    `<path d="${MOUTHS[mouthKey]}" stroke="#123842" stroke-width="3" fill="${mouthFill}"/>` +
    `<path d="M120 171Q167 199 211 171L218 190Q164 211 113 190Z" fill="${a}" stroke="#10343E" stroke-width="3"/>` +
    `<path d="M166 190L177 182L212 217L179 213Z" fill="${a}" stroke="#10343E" stroke-width="3"/>` +
    `<circle cx="165" cy="193" r="9" fill="#FFDF80" stroke="#10343E" stroke-width="3"/>` +
    `</g></svg>`

  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
