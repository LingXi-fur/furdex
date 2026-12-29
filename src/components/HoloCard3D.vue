<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  computeCombatPower,
  computeRadarPolygonPoints,
  ELEMENT_META,
  RARITY_THEMES,
  resolveCardArtUrl,
  type FurDexCard,
} from '../core/cardModel'
import { useLocale } from '../i18n'

const props = defineProps<{
  card: FurDexCard
  flipped: boolean
}>()

const emit = defineEmits<{
  toggleFlip: []
}>()

const { t, isZh } = useLocale()

const tiltX = ref(0)
const tiltY = ref(0)
const glareX = ref(50)
const glareY = ref(35)
const hovering = ref(false)

const theme = computed(() => RARITY_THEMES[props.card.rarity])
const elem = computed(() => ELEMENT_META[props.card.element])
const isLight = computed(() => Boolean(theme.value.textDark))
const artUrl = computed(() => resolveCardArtUrl(props.card, import.meta.env.BASE_URL))
const combatPower = computed(() => computeCombatPower(props.card.stats))
const radarPoints = computed(() => computeRadarPolygonPoints(props.card.stats, 110, 102, 72))

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
function onPointerMove(e: MouseEvent) {
  if (reduceMotion.matches) return
  const target = e.currentTarget as HTMLElement | null
  if (!target) return
  const rect = target.getBoundingClientRect()
  const px = (e.clientX - rect.left) / rect.width // 0..1
  const py = (e.clientY - rect.top) / rect.height // 0..1
  tiltY.value = (px - 0.5) * 28
  tiltX.value = (0.5 - py) * 24
  glareX.value = Math.round(px * 100)
  glareY.value = Math.round(py * 100)
  hovering.value = true
}

function onPointerLeave() {
  hovering.value = false
  tiltX.value = 0
  tiltY.value = 0
  glareX.value = 50
  glareY.value = 35
}

const cardTransformStyle = computed(() => {
  const flipY = props.flipped ? 180 : 0
  return {
    transform: `rotateX(${tiltX.value}deg) rotateY(${tiltY.value + flipY}deg) scale(${hovering.value ? 1.03 : 1})`,
  }
})

const holoOverlayStyle = computed(() => ({
  background: `
    radial-gradient(circle at ${glareX.value}% ${glareY.value}%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 48%),
    linear-gradient(${115 + (glareX.value - 50) * 1.4}deg,
      rgba(56,189,248,0.0) 15%,
      rgba(56,189,248,0.28) 32%,
      rgba(192,132,252,0.32) 48%,
      rgba(244,114,182,0.32) 62%,
      rgba(251,191,36,0.28) 76%,
      rgba(255,255,255,0.0) 92%)
  `,
  opacity: hovering.value ? 0.95 : 0.42,
}))

const statMeta = computed(() => [
  { label: isZh.value ? '毛茸茸' : 'Fluff', val: props.card.stats.fluff, x: 110, y: 18 },
  { label: isZh.value ? '出片率' : 'Photo', val: props.card.stats.photogenic, x: 186, y: 60 },
  { label: isZh.value ? '社牛值' : 'Social', val: props.card.stats.social, x: 186, y: 148 },
  { label: isZh.value ? '耐热力' : 'Stamina', val: props.card.stats.stamina, x: 110, y: 192 },
  { label: isZh.value ? '好rua度' : 'Boop', val: props.card.stats.boopability, x: 34, y: 148 },
  { label: isZh.value ? '整活值' : 'Chaos', val: props.card.stats.chaos, x: 34, y: 60 },
])
</script>

<template>
  <div
    class="furdex-perspective w-[340px] sm:w-[372px] aspect-[744/1039] select-none cursor-pointer"
    tabindex="0"
    role="button"
    :aria-label="t('翻转卡片', 'Flip card')"
    :aria-pressed="flipped"
    @keydown.enter.prevent="emit('toggleFlip')"
    @keydown.space.prevent="emit('toggleFlip')"
    @mousemove="onPointerMove"
    @mouseleave="onPointerLeave"
    @click="emit('toggleFlip')"
  >
    <div
      class="relative w-full h-full furdex-preserve-3d transition-transform duration-200 ease-out"
      :style="cardTransformStyle"
    >
      <!-- FRONT FACE -->
      <div
        class="absolute inset-0 furdex-backface-hidden rounded-[22px] p-[9px] shadow-[0_25px_65px_-12px_rgba(0,0,0,0.75)] overflow-hidden"
        :style="{ background: theme.borderGrad }"
      >
        <div
          class="relative w-full h-full rounded-[15px] p-3.5 flex flex-col justify-between overflow-hidden"
          :style="{ background: theme.frameBg }"
          :class="isLight ? 'text-zinc-900' : 'text-white'"
        >
          <!-- Header Row -->
          <div class="relative z-10 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span
                class="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider text-zinc-950 font-mono"
                :style="{ backgroundColor: theme.accentHex }"
              >
                {{ card.rarity }} · HOLO
              </span>
              <span class="text-base sm:text-lg font-black font-mono tracking-tight">
                {{ elem.emoji }} HP {{ card.hp }}
              </span>
            </div>
            <h2 class="text-lg sm:text-xl font-black tracking-tight leading-tight truncate">
              {{ card.name }}
            </h2>
            <p class="text-[11px] font-semibold truncate" :class="isLight ? 'text-stone-600' : 'text-zinc-400'">
              {{ card.title }} · {{ card.species }}
            </p>
          </div>

          <!-- Artwork Window -->
          <div
            class="relative z-10 my-2 flex-1 min-h-[185px] max-h-[215px] rounded-xl overflow-hidden border-2 shadow-inner"
            :style="{ borderColor: theme.accentHex }"
          >
            <img
              v-if="artUrl"
              :src="artUrl"
              :alt="card.name"
              class="w-full h-full object-cover"
            />
            <!-- Procedural Glowing Crest when no custom image -->
            <div
              v-else
              class="w-full h-full flex flex-col items-center justify-center relative overflow-hidden"
              :style="{
                background: `radial-gradient(circle at 50% 45%, ${elem.color}bb 0%, #09090b 85%)`,
              }"
            >
              <div class="absolute w-40 h-40 rounded-full border border-white/25" />
              <div class="absolute w-28 h-28 rounded-full border border-white/20" />
              <span class="text-6xl drop-shadow-lg relative">{{ elem.emoji }}</span>
              <span class="text-[11px] font-extrabold tracking-widest uppercase text-white/80 mt-2 relative">
                {{ card.rarity }} GENE CREST
              </span>
            </div>

            <span
              class="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-zinc-950/70 text-[10px] font-mono font-bold text-white backdrop-blur-xs"
            >
              {{ card.cardNo }}
            </span>
          </div>

          <!-- 2 Signature Skills -->
          <div class="relative z-10 space-y-1.5">
            <div
              v-for="(sk, idx) in card.skills"
              :key="idx"
              class="rounded-xl px-2.5 py-2 border"
              :class="
                isLight
                  ? 'bg-white/80 border-pink-200/80'
                  : 'bg-white/[0.06] border-white/10'
              "
            >
              <div class="flex items-center justify-between gap-2 text-xs font-extrabold">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="shrink-0 text-[11px]">{{ sk.cost }}</span>
                  <span class="truncate">{{ sk.name }}</span>
                </div>
                <span class="font-mono shrink-0" :style="{ color: theme.accentHex }">
                  {{ sk.damage }}
                </span>
              </div>
              <p
                class="text-[10px] leading-snug mt-0.5 line-clamp-2"
                :class="isLight ? 'text-stone-600' : 'text-zinc-300'"
              >
                {{ sk.desc }}
              </p>
            </div>
          </div>

          <!-- Flavor & Footer -->
          <div class="relative z-10 pt-1.5 space-y-1">
            <p
              class="text-[10px] italic line-clamp-2 leading-snug"
              :class="isLight ? 'text-stone-500' : 'text-zinc-400'"
            >
              {{ card.flavorText }}
            </p>
            <div
              class="pt-1 border-t flex items-center justify-between text-[9px] font-mono font-bold"
              :class="isLight ? 'border-black/10 text-stone-500' : 'border-white/10 text-zinc-400'"
            >
              <span class="truncate">{{ card.conTag }}</span>
              <span class="truncate"><template v-if="card.maker">{{ t('装师', 'Maker') }} {{ card.maker }} · </template>FurDex</span>
            </div>
          </div>

          <!-- Dynamic Rainbow Holographic Foil Overlay -->
          <div
            class="pointer-events-none absolute inset-0 z-20 mix-blend-color-dodge transition-opacity duration-200"
            :style="holoOverlayStyle"
          />
          <!-- Micro Foil Sparkle Grain -->
          <div
            class="pointer-events-none absolute inset-0 z-20 opacity-20"
            style="
              background-image: radial-gradient(rgba(255, 255, 255, 0.85) 0.75px, transparent 0.75px);
              background-size: 14px 14px;
            "
          />
        </div>
      </div>

      <!-- BACK FACE (6-Axis RPG Radar Chart + Social Profile) -->
      <div
        class="absolute inset-0 furdex-backface-hidden furdex-rotate-y-180 rounded-[22px] p-[9px] shadow-[0_25px_65px_-12px_rgba(0,0,0,0.75)] overflow-hidden"
        :style="{ background: theme.borderGrad }"
      >
        <div
          class="relative w-full h-full rounded-[15px] p-4 flex flex-col justify-between overflow-hidden"
          :style="{ background: theme.frameBg }"
          :class="isLight ? 'text-zinc-900' : 'text-white'"
        >
          <div class="text-center space-y-0.5">
            <p class="text-[10px] font-mono font-extrabold tracking-widest" :style="{ color: theme.accentHex }">
              FURDEX PROFILE · {{ card.cardNo }}
            </p>
            <h3 class="text-lg font-black truncate">{{ card.name }}</h3>
            <p class="text-xs font-mono font-extrabold" :style="{ color: theme.accentHex }">
              CP {{ combatPower }}
            </p>
          </div>

          <!-- Hexagonal 6-Axis Radar SVG -->
          <div class="flex items-center justify-center my-1">
            <svg viewBox="0 0 220 208" class="w-56 h-52 overflow-visible">
              <polygon
                v-for="r in [24, 48, 72]"
                :key="r"
                :points="
                  [0, 1, 2, 3, 4, 5]
                    .map((i) => {
                      const a = ((-90 + i * 60) * Math.PI) / 180
                      return `${(110 + Math.cos(a) * r).toFixed(1)},${(102 + Math.sin(a) * r).toFixed(1)}`
                    })
                    .join(' ')
                "
                fill="none"
                :stroke="isLight ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.18)'"
                stroke-width="1.2"
              />
              <polygon
                :points="radarPoints"
                :fill="`${theme.accentHex}44`"
                :stroke="theme.accentHex"
                stroke-width="2.5"
              />
              <text
                v-for="st in statMeta"
                :key="st.label"
                :x="st.x"
                :y="st.y"
                text-anchor="middle"
                font-size="10"
                font-weight="800"
                :fill="isLight ? '#27272A' : '#E4E4E7'"
              >
                {{ st.label }} {{ st.val }}
              </text>
            </svg>
          </div>

          <!-- Back Profile & Social Claim Card -->
          <div
            class="rounded-xl p-3 space-y-1.5 text-[11px] border"
            :class="isLight ? 'bg-white/80 border-pink-200' : 'bg-white/[0.06] border-white/10'"
          >
            <div class="flex justify-between gap-2">
              <span class="font-bold opacity-70">🐾 {{ t('物种', 'Species') }}</span>
              <span class="font-bold truncate">{{ card.species }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="font-bold opacity-70">🧵 {{ t('装师', 'Maker') }}</span>
              <span class="font-bold truncate">{{ card.maker || '-' }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="font-bold opacity-70">📸 {{ t('摄影', 'Photo') }}</span>
              <span class="font-bold truncate">{{ card.photographer || '-' }}</span>
            </div>
            <div class="flex justify-between gap-2 pt-1 border-t border-current/10">
              <span class="font-bold" :style="{ color: theme.accentHex }">🔗 {{ t('返图认领', 'Social') }}</span>
              <span class="font-extrabold truncate">{{ card.socialHandle || '-' }}</span>
            </div>
          </div>

          <p class="text-center text-[9px] font-mono opacity-60">
            {{ t('点击卡片翻回正面 · 63×88mm 300DPI 标准闪卡', 'Click to flip · 63×88mm 300DPI TCG Card') }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
