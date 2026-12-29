<script setup lang="ts">
import {
  BookmarkPlus,
  Check,
  Dna,
  Download,
  ExternalLink,
  Film,
  FolderOpen,
  Globe,
  ImagePlus,
  Link2,
  MessageCircle,
  RotateCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-vue-next'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import HoloCard3D from './components/HoloCard3D.vue'
import {
  renderA4NineUpSheetCanvas,
  renderCardBackCanvas,
  renderCardFrontCanvas,
  recordHoloSweepWebm,
} from './core/cardCanvasExporter'
import {
  buildCardShareUrl,
  decodeCardFromToken,
  ELEMENT_META,
  generateHybridCard,
  HYBRID_SPECIES_LIST,
  parseBinderJson,
  RARITY_THEMES,
  resolveCardArtUrl,
  serializeBinderJson,
  STARTER_CARDS,
  type CardElement,
  type CardRarity,
  type FurDexCard,
} from './core/cardModel'
import { useLocale } from './i18n'

const { t, isZh, toggleLocale } = useLocale()

const BINDER_STORAGE_KEY = 'furdex:binder:v1'
const LOGO_URL = `${import.meta.env.BASE_URL}favicon.svg`
const REPO_URL = 'https://github.com/LingXi-fur/furdex'
const DISCUSSIONS_URL = `${REPO_URL}/discussions`
const FEEDBACK_URL = 'https://lingxi-fur.github.io/?app=furdex#feedback'
const HUB_URL = 'https://lingxi-fur.github.io/'

type StudioTab = 'edit' | 'fusion' | 'binder'

function loadInitialCardAndView(): { card: FurDexCard; viewOnly: boolean } {
  let card: FurDexCard = JSON.parse(JSON.stringify(STARTER_CARDS[0])) as FurDexCard
  let viewOnly = false
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search)
    if (params.get('view') === '1') viewOnly = true
    const m = window.location.hash.match(/c=([A-Za-z0-9_-]+)/)
    if (m?.[1]) {
      const decoded = decodeCardFromToken(m[1])
      if (decoded) card = decoded
    }
  }
  return { card, viewOnly }
}

function loadBinder(): FurDexCard[] {
  try {
    const raw = localStorage.getItem(BINDER_STORAGE_KEY)
    if (raw) {
      const parsed = parseBinderJson(raw)
      if (parsed && parsed.length > 0) return parsed
    }
  } catch {
    // ignore
  }
  return JSON.parse(JSON.stringify(STARTER_CARDS)) as FurDexCard[]
}

const init = loadInitialCardAndView()
const card = reactive<FurDexCard>(init.card)
const viewOnlyMode = ref(init.viewOnly)
const binder = ref<FurDexCard[]>(loadBinder())
const activeTab = ref<StudioTab>('edit')
const isFlipped = ref(false)

// Gene Fusion picker state
const speciesA = ref<string>('fox')
const speciesB = ref<string>('dragon')

// Export & UI feedback
const copiedShare = ref(false)
const savedNotice = ref('')
const isRecording = ref(false)
const recordProgress = ref(0)
const photoInputRef = ref<HTMLInputElement | null>(null)
const binderInputRef = ref<HTMLInputElement | null>(null)
const customObjectUrls: string[] = []

watch(
  binder,
  (list) => {
    try {
      localStorage.setItem(BINDER_STORAGE_KEY, serializeBinderJson(list))
    } catch {
      // ignore
    }
  },
  { deep: true },
)

const rarityKeys = Object.keys(RARITY_THEMES) as CardRarity[]
const elementKeys = Object.keys(ELEMENT_META) as CardElement[]
const resolvedArt = computed(() => resolveCardArtUrl(card, import.meta.env.BASE_URL))

function loadCardIntoEditor(src: FurDexCard) {
  const copy = JSON.parse(JSON.stringify(src)) as FurDexCard
  Object.assign(card, copy)
  isFlipped.value = false
}

function onUploadCustomArt(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !file.type.startsWith('image/')) return
  const url = URL.createObjectURL(file)
  customObjectUrls.push(url)
  card.artPresetKey = 'custom'
  card.customArtUrl = url
}

function summonHybrid() {
  const fused = generateHybridCard(speciesA.value, speciesB.value)
  loadCardIntoEditor(fused)
  savedNotice.value = t(`🧬 基因融合成功！召唤出 ${fused.rarity} 闪卡「${fused.name}」`, `🧬 Fused ${fused.rarity} card "${fused.name}"!`)
  setTimeout(() => (savedNotice.value = ''), 2800)
}

function saveToBinder() {
  const snapshot = JSON.parse(JSON.stringify(card)) as FurDexCard
  const idx = binder.value.findIndex((c) => c.id === snapshot.id)
  if (idx >= 0) {
    binder.value[idx] = snapshot
  } else {
    binder.value.unshift(snapshot)
  }
  savedNotice.value = t(`已收藏「${snapshot.name}」到我的图鉴册！`, `Saved "${snapshot.name}" to Binder!`)
  setTimeout(() => (savedNotice.value = ''), 2400)
}

function removeFromBinder(id: string) {
  binder.value = binder.value.filter((c) => c.id !== id)
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

async function downloadFrontPng() {
  const canvas = await renderCardFrontCanvas(card, resolvedArt.value, isZh.value)
  canvas.toBlob((blob) => {
    if (!blob) return
    const safe = (card.name || 'FurDex').replace(/[\\/:*?"<>|\s]+/g, '_')
    triggerDownload(blob, `${safe}_${card.rarity}_Front_300DPI.png`)
  }, 'image/png')
}

function downloadBackPng() {
  const canvas = renderCardBackCanvas(card, isZh.value)
  canvas.toBlob((blob) => {
    if (!blob) return
    const safe = (card.name || 'FurDex').replace(/[\\/:*?"<>|\s]+/g, '_')
    triggerDownload(blob, `${safe}_Back_Profile_300DPI.png`)
  }, 'image/png')
}

async function downloadA4Sheet(side: 'front' | 'back') {
  savedNotice.value = t('正在本地拼版 300DPI A4 九宫格...', 'Rendering 300DPI A4 9-Up sheet...')
  const nineCopies = Array.from({ length: 9 }, () => card)
  const sheet = await renderA4NineUpSheetCanvas(
    nineCopies,
    (c) => resolveCardArtUrl(c, import.meta.env.BASE_URL),
    side,
    isZh.value,
  )
  sheet.toBlob((blob) => {
    if (!blob) return
    const safe = (card.name || 'FurDex').replace(/[\\/:*?"<>|\s]+/g, '_')
    triggerDownload(blob, `${safe}_A4_9Up_${side === 'front' ? 'Front' : 'Back_Mirrored'}_300DPI.png`)
    savedNotice.value = t(
      `✅ 已导出 A4 九宫格${side === 'front' ? '正面' : '镜像背面'}拼版 PNG！`,
      `✅ Exported A4 9-up ${side} print sheet!`,
    )
    setTimeout(() => (savedNotice.value = ''), 2800)
  }, 'image/png')
}

async function exportHoloWebm() {
  if (isRecording.value) return
  isRecording.value = true
  recordProgress.value = 0
  try {
    const blob = await recordHoloSweepWebm(card, resolvedArt.value, isZh.value, (pct) => {
      recordProgress.value = pct
    })
    const safe = (card.name || 'FurDex').replace(/[\\/:*?"<>|\s]+/g, '_')
    triggerDownload(blob, `${safe}_3DHoloShowcase.webm`)
  } catch (err) {
    savedNotice.value =
      err instanceof Error ? err.message : t('当前浏览器暂不支持 WebM 录制', 'WebM recording unsupported')
    setTimeout(() => (savedNotice.value = ''), 3200)
  } finally {
    isRecording.value = false
    recordProgress.value = 0
  }
}

async function copyShareLink() {
  const baseUrl = `${window.location.origin}${window.location.pathname}`
  const url = buildCardShareUrl(baseUrl, card, true)
  try {
    await navigator.clipboard.writeText(url)
    copiedShare.value = true
    setTimeout(() => (copiedShare.value = false), 2200)
  } catch {
    // ignore
  }
}

function exportBinderJsonFile() {
  const json = serializeBinderJson(binder.value)
  triggerDownload(
    new Blob([json], { type: 'application/json;charset=utf-8' }),
    `FurDex_Binder_${binder.value.length}cards.json`,
  )
}

async function onImportBinderJson(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const parsed = parseBinderJson(await file.text())
  if (!parsed) {
    savedNotice.value = t('图鉴文件格式无效', 'Invalid binder JSON')
    return
  }
  binder.value = parsed
  savedNotice.value = t(`已导入 ${parsed.length} 张图鉴闪卡！`, `Imported ${parsed.length} cards!`)
  setTimeout(() => (savedNotice.value = ''), 2600)
}

onUnmounted(() => {
  for (const u of customObjectUrls) URL.revokeObjectURL(u)
})
</script>

<template>
  <!-- VIEW-ONLY 3D COLLECTOR SHOWCASE MODE (?view=1) -->
  <div
    v-if="viewOnlyMode"
    class="min-h-screen bg-[radial-gradient(ellipse_at_top,#1e1b4b_0%,#09090b_70%)] text-white flex flex-col items-center justify-center p-6 gap-6"
  >
    <div class="text-center space-y-1">
      <p class="text-xs font-mono font-bold text-amber-400 tracking-widest uppercase">
        ✨ FURDEX 3D HOLOGRAPHIC SHOWCASE
      </p>
      <p class="text-xs text-zinc-400">
        {{ t('移动鼠标感受 3D 彩虹镭射反光 · 点击卡片 180° 翻转查看雷达档案与社媒认领', 'Move cursor for 3D holo tilt · Click card to flip & view profile') }}
      </p>
    </div>

    <HoloCard3D :card="card" :flipped="isFlipped" @toggle-flip="isFlipped = !isFlipped" />

    <div class="flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold cursor-pointer"
        @click="isFlipped = !isFlipped"
      >
        <RotateCw class="w-4 h-4" />
        {{ isFlipped ? t('翻回正面', 'Show Front') : t('翻转看背面档案', 'Flip to Back') }}
      </button>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold cursor-pointer"
        @click="viewOnlyMode = false"
      >
        <Sparkles class="w-4 h-4" />
        {{ t('我也要做一张 3D 闪卡', 'Create Your Own Card') }}
      </button>
    </div>
  </div>

  <!-- FULL COLLECTOR STUDIO -->
  <div v-else class="min-h-screen flex flex-col bg-[#0b0b10] text-zinc-100">
    <!-- Top Header -->
    <header class="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <img :src="LOGO_URL" alt="FurDex" class="w-9 h-9 rounded-xl shadow-xs" />
          <div class="leading-tight">
            <div class="flex items-center gap-1.5">
              <span class="font-extrabold text-base tracking-tight text-white">FurDex</span>
              <span class="text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 rounded-md">
                v1.0
              </span>
            </div>
            <p class="text-[11px] text-zinc-400 hidden sm:block">
              {{ t('兽设 3D 镭射集换闪卡工坊 · 63×88mm 300DPI 实体印制 & 动图录制', '3D Holographic Fursona TCG Card Studio · 300DPI Print & WebM') }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold transition cursor-pointer"
            @click="viewOnlyMode = true"
          >
            <Sparkles class="w-3.5 h-3.5" />
            {{ t('全屏赏卡模式', '3D Showcase') }}
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200 cursor-pointer"
            @click="toggleLocale"
          >
            <Globe class="w-3.5 h-3.5 text-zinc-400" />
            {{ isZh ? 'EN' : '中文' }}
          </button>

          <a
            :href="REPO_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200"
          >
            GitHub
            <ExternalLink class="w-3 h-3 text-zinc-400" />
          </a>
        </div>
      </div>
    </header>

    <!-- Main 2-Column Studio -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <!-- Left: 3D Holographic Card Stage + Export Actions -->
      <section class="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
        <div
          class="relative rounded-3xl border border-zinc-800 bg-[radial-gradient(ellipse_at_top,#1e1b4b_0%,#09090b_72%)] p-6 sm:p-8 flex flex-col items-center gap-5 overflow-hidden"
        >
          <p class="text-[11px] font-semibold text-zinc-400 text-center">
            ✨ {{ t('移动鼠标体验 3D 彩虹镭射反光 · 点击卡片 180° 翻转看背面六维雷达', 'Move cursor for 3D holo foil · Click card to flip 180°') }}
          </p>

          <HoloCard3D :card="card" :flipped="isFlipped" @toggle-flip="isFlipped = !isFlipped" />

          <div class="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white transition cursor-pointer"
              @click="isFlipped = !isFlipped"
            >
              <RotateCw class="w-3.5 h-3.5 text-amber-400" />
              {{ isFlipped ? t('翻回正面技能面', 'Flip to Front') : t('翻转看背面雷达档案', 'Flip to Back Profile') }}
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-emerald-700 text-xs font-bold text-white transition cursor-pointer"
              @click="saveToBinder"
            >
              <BookmarkPlus class="w-3.5 h-3.5 text-emerald-400" />
              {{ t('收入我的图鉴册', 'Save to Binder') }}
            </button>
          </div>
          <p v-if="savedNotice" class="text-xs font-bold text-amber-300 text-center">{{ savedNotice }}</p>
        </div>

        <!-- Export Action Grid -->
        <div class="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-2.5">
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold transition cursor-pointer"
              @click="downloadFrontPng"
            >
              <Download class="w-4 h-4" />
              {{ t('正面 300DPI PNG', 'Front 300DPI PNG') }}
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition cursor-pointer"
              @click="downloadBackPng"
            >
              <Download class="w-4 h-4 text-sky-400" />
              {{ t('背面雷达 PNG', 'Back Radar PNG') }}
            </button>
            <button
              type="button"
              :disabled="isRecording"
              class="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-extrabold transition cursor-pointer"
              @click="exportHoloWebm"
            >
              <Film class="w-4 h-4" />
              {{ isRecording ? t(`录制中 ${recordProgress}%`, `Recording ${recordProgress}%`) : t('录 3 秒镭射动图 WebM', 'Record Holo WebM') }}
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-fuchsia-700 text-white text-xs font-bold transition cursor-pointer"
              @click="copyShareLink"
            >
              <Check v-if="copiedShare" class="w-4 h-4 text-emerald-400" />
              <Link2 v-else class="w-4 h-4" />
              {{ copiedShare ? t('已复制 3D 展示链接！', 'Copied 3D Link!') : t('复制 3D 闪卡分享链', 'Copy 3D Share URL') }}
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600/20 border border-emerald-500/40 hover:bg-emerald-600/30 text-emerald-200 text-xs font-extrabold transition cursor-pointer"
              @click="downloadA4Sheet('front')"
            >
              <Download class="w-4 h-4" />
              {{ t('A4 九宫格正面拼版', 'A4 9-Up Front') }}
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-600/20 border border-sky-500/40 hover:bg-sky-600/30 text-sky-200 text-xs font-extrabold transition cursor-pointer"
              @click="downloadA4Sheet('back')"
            >
              <Download class="w-4 h-4" />
              {{ t('A4 镜像背面拼版', 'A4 9-Up Back') }}
            </button>
          </div>
          <p class="text-[11px] text-zinc-500 text-center">
            {{ t('单张精确 63×88mm，A4 九宫格含裁切角标且背面已镜像对位，打印店双面长边翻转直出！', 'Exact 63×88mm singles & A4 9-up sheets with crop marks + mirrored duplex backs!') }}
          </p>
        </div>
      </section>

      <!-- Right: Studio Tabs (Customize / Gene Fusion / Collector Binder) -->
      <section class="lg:col-span-7 space-y-4">
        <div class="grid grid-cols-3 gap-1.5 bg-zinc-900 border border-zinc-800 p-1 rounded-2xl">
          <button
            type="button"
            class="py-2.5 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer"
            :class="activeTab === 'edit' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-white'"
            @click="activeTab = 'edit'"
          >
            ✨ {{ t('闪卡定制', 'Card Editor') }}
          </button>
          <button
            type="button"
            class="py-2.5 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer"
            :class="activeTab === 'fusion' ? 'bg-fuchsia-500 text-white' : 'text-zinc-400 hover:text-white'"
            @click="activeTab = 'fusion'"
          >
            🧬 {{ t('兽设基因融合抽卡', 'Gene Fusion Gacha') }}
          </button>
          <button
            type="button"
            class="py-2.5 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer"
            :class="activeTab === 'binder' ? 'bg-sky-500 text-zinc-950' : 'text-zinc-400 hover:text-white'"
            @click="activeTab = 'binder'"
          >
            🗂️ {{ t(`我的图鉴册 (${binder.length})`, `Binder (${binder.length})`) }}
          </button>
        </div>

        <!-- TAB 1: CARD EDITOR -->
        <div v-if="activeTab === 'edit'" class="rounded-3xl bg-zinc-900 border border-zinc-800 p-5 sm:p-6 space-y-5">
          <!-- Starter Cards + Upload Photo -->
          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-zinc-300">{{ t('演示卡组 & 照片立绘', 'Starter Cards & Card Art') }}</span>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold transition cursor-pointer"
                @click="photoInputRef?.click()"
              >
                <ImagePlus class="w-3.5 h-3.5" />
                {{ t('上传自己的毛片 / 兽设图', 'Upload Fursuit / OC Art') }}
              </button>
              <input ref="photoInputRef" type="file" accept="image/*" class="hidden" @change="onUploadCustomArt" />
            </div>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="sc in STARTER_CARDS"
                :key="sc.id"
                type="button"
                class="px-3 py-2 rounded-xl border text-left text-xs font-bold transition cursor-pointer truncate"
                :class="card.cardNo === sc.cardNo ? 'border-amber-400 bg-amber-500/15 text-amber-200' : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500'"
                @click="loadCardIntoEditor(sc)"
              >
                {{ ELEMENT_META[sc.element].emoji }} {{ sc.name }}
              </button>
            </div>
          </div>

          <!-- Rarity Foil & Element -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-2">
              <span class="text-xs font-extrabold text-zinc-300">{{ t('闪卡稀有度卡框', 'Foil Rarity Frame') }}</span>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="rk in rarityKeys"
                  :key="rk"
                  type="button"
                  class="px-2.5 py-2 rounded-xl border text-[11px] font-extrabold transition cursor-pointer"
                  :class="card.rarity === rk ? 'border-amber-400 bg-amber-500/15 text-white' : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-white'"
                  @click="card.rarity = rk"
                >
                  {{ t(RARITY_THEMES[rk].zh, RARITY_THEMES[rk].en) }}
                </button>
              </div>
            </div>

            <div class="space-y-2">
              <span class="text-xs font-extrabold text-zinc-300">{{ t('元素属性', 'Element Attribute') }}</span>
              <div class="grid grid-cols-3 gap-1.5">
                <button
                  v-for="ek in elementKeys"
                  :key="ek"
                  type="button"
                  class="px-2 py-2 rounded-xl border text-xs font-bold transition cursor-pointer"
                  :class="card.element === ek ? 'border-sky-400 bg-sky-500/15 text-white' : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-white'"
                  @click="card.element = ek"
                >
                  {{ ELEMENT_META[ek].emoji }} {{ t(ELEMENT_META[ek].zh, ELEMENT_META[ek].en) }}
                </button>
              </div>
            </div>
          </div>

          <!-- Basic Fields -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label class="sm:col-span-2 space-y-1">
              <span class="font-bold text-zinc-400">{{ t('毛毛 / 兽设卡名', 'Card Name') }}</span>
              <input v-model="card.name" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white font-bold focus:border-amber-400 focus:outline-none" />
            </label>
            <label class="space-y-1">
              <span class="font-bold text-zinc-400">HP</span>
              <input v-model.number="card.hp" type="number" step="10" min="50" max="990" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-amber-300 font-mono font-bold" />
            </label>
            <label class="space-y-1">
              <span class="font-bold text-zinc-400">{{ t('称号', 'Title') }}</span>
              <input v-model="card.title" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white" />
            </label>
            <label class="space-y-1">
              <span class="font-bold text-zinc-400">{{ t('物种', 'Species') }}</span>
              <input v-model="card.species" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white" />
            </label>
            <label class="space-y-1">
              <span class="font-bold text-zinc-400">{{ t('卡号 / 展会标签', 'Card No.') }}</span>
              <input v-model="card.cardNo" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white font-mono" />
            </label>
          </div>

          <!-- 2 Editable Skills -->
          <div class="space-y-2.5">
            <span class="text-xs font-extrabold text-zinc-300">{{ t('专属技能栏 (2个)', 'Signature Skills') }}</span>
            <div v-for="(sk, idx) in card.skills" :key="idx" class="rounded-2xl bg-zinc-950 border border-zinc-800 p-3 space-y-2 text-xs">
              <div class="grid grid-cols-12 gap-2">
                <input v-model="sk.cost" type="text" class="col-span-3 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-center" placeholder="❄️🐾" />
                <input v-model="sk.name" type="text" class="col-span-6 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white font-bold" />
                <input v-model="sk.damage" type="text" class="col-span-3 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-amber-300 font-mono font-bold text-center" />
              </div>
              <input v-model="sk.desc" type="text" class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-300" />
            </div>
          </div>

          <!-- 6-Axis Radar Sliders -->
          <div class="space-y-2">
            <span class="text-xs font-extrabold text-zinc-300">
              {{ t('背面六维能力值（翻转卡片实时预览）', 'Back Face 6-Axis RPG Radar Stats') }}
            </span>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px]">
              <label
                v-for="item in ([
                  { key: 'fluff', zh: '毛茸茸度', en: 'Fluff' },
                  { key: 'photogenic', zh: '出片率', en: 'Photogenic' },
                  { key: 'social', zh: '社牛值', en: 'Social' },
                  { key: 'stamina', zh: '耐热体力', en: 'Stamina' },
                  { key: 'boopability', zh: '好rua度', en: 'Boopability' },
                  { key: 'chaos', zh: '整活指数', en: 'Chaos' },
                ] as const)"
                :key="item.key"
                class="rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 space-y-1"
              >
                <div class="flex justify-between font-bold text-zinc-300">
                  <span>{{ t(item.zh, item.en) }}</span>
                  <span class="font-mono text-amber-400">{{ card.stats[item.key] }}</span>
                </div>
                <input v-model.number="card.stats[item.key]" type="range" min="10" max="100" class="w-full accent-amber-500" />
              </label>
            </div>
          </div>

          <!-- Flavor & Credits -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1 border-t border-zinc-800">
            <label class="sm:col-span-2 space-y-1">
              <span class="font-bold text-zinc-400">{{ t('兽设台词 / 卡面语录', 'Flavor Text') }}</span>
              <input v-model="card.flavorText" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-zinc-200" />
            </label>
            <label class="space-y-1">
              <span class="font-bold text-zinc-400">🧵 {{ t('装师', 'Maker') }}</span>
              <input v-model="card.maker" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white" />
            </label>
            <label class="space-y-1">
              <span class="font-bold text-zinc-400">📸 {{ t('摄影', 'Photographer') }}</span>
              <input v-model="card.photographer" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white" />
            </label>
            <label class="space-y-1">
              <span class="font-bold text-zinc-400">🔗 {{ t('背面返图社媒账号', 'Social Handle') }}</span>
              <input v-model="card.socialHandle" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white" />
            </label>
            <label class="space-y-1">
              <span class="font-bold text-zinc-400">🎪 {{ t('兽聚限定标签', 'Con Edition Tag') }}</span>
              <input v-model="card.conTag" type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white" />
            </label>
          </div>
        </div>

        <!-- TAB 2: HYBRID GENE FUSION GACHA -->
        <div v-else-if="activeTab === 'fusion'" class="rounded-3xl bg-zinc-900 border border-zinc-800 p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-base font-extrabold text-white flex items-center gap-2">
              <Dna class="w-5 h-5 text-fuchsia-400" />
              {{ t('兽设基因融合实验室 · 任意双物种抽闪卡', 'Hybrid Fursona Gene Fusion Lab') }}
            </h2>
            <p class="text-xs text-zinc-400 leading-relaxed">
              {{ t('没有现成约稿图也能玩！任选 2 个物种进行基因融合，随机抽取稀有度卡框、专属兽圈搞笑技能与六维雷达面板，抽完还能换上你的毛片或微调文案！', 'Pick any 2 species to fuse a brand-new SSR/UR hybrid fursona card with randomized fandom skills & radar stats!') }}
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-2">
              <span class="text-xs font-extrabold text-amber-300">{{ t('基因 A（主血统）', 'Gene A (Primary)') }}</span>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="sp in HYBRID_SPECIES_LIST"
                  :key="`a-${sp.id}`"
                  type="button"
                  class="py-2 px-2.5 rounded-xl border text-xs font-bold text-left transition cursor-pointer"
                  :class="speciesA === sp.id ? 'border-amber-400 bg-amber-500/20 text-white' : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-white'"
                  @click="speciesA = sp.id"
                >
                  {{ sp.emoji }} {{ t(sp.zh, sp.en) }}
                </button>
              </div>
            </div>

            <div class="space-y-2">
              <span class="text-xs font-extrabold text-fuchsia-300">{{ t('基因 B（融合血统）', 'Gene B (Hybrid)') }}</span>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="sp in HYBRID_SPECIES_LIST"
                  :key="`b-${sp.id}`"
                  type="button"
                  class="py-2 px-2.5 rounded-xl border text-xs font-bold text-left transition cursor-pointer"
                  :class="speciesB === sp.id ? 'border-fuchsia-400 bg-fuchsia-500/20 text-white' : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-white'"
                  @click="speciesB = sp.id"
                >
                  {{ sp.emoji }} {{ t(sp.zh, sp.en) }}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-fuchsia-500 to-sky-500 hover:brightness-110 text-white font-black text-sm shadow-lg transition cursor-pointer"
            @click="summonHybrid"
          >
            🧬 {{ t('启动基因融合 · 抽取限定 3D 兽设闪卡！', 'Fuse Genes & Summon 3D Holo Card!') }}
          </button>
        </div>

        <!-- TAB 3: COLLECTOR BINDER -->
        <div v-else class="rounded-3xl bg-zinc-900 border border-zinc-800 p-5 sm:p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-extrabold text-white flex items-center gap-2">
                <FolderOpen class="w-4 h-4 text-sky-400" />
                {{ t('我的本地兽设图鉴册 (FurDex Binder)', 'Local FurDex Collector Binder') }}
              </h2>
              <p class="text-[11px] text-zinc-400 mt-0.5">
                {{ t('点击任意卡片加载到左侧 3D 展台欣赏；支持导出/导入 JSON 与朋友交换图鉴卡！', 'Click any card to inspect in 3D, or export/import JSON to trade with friends!') }}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 cursor-pointer"
                @click="exportBinderJsonFile"
              >
                <Download class="w-3.5 h-3.5" />
                {{ t('导出图鉴', 'Export') }}
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 cursor-pointer"
                @click="binderInputRef?.click()"
              >
                <Upload class="w-3.5 h-3.5" />
                {{ t('导入交换卡', 'Import') }}
              </button>
              <input ref="binderInputRef" type="file" accept=".json,application/json" class="hidden" @change="onImportBinderJson" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="item in binder"
              :key="item.id"
              class="rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-amber-400/70 p-3.5 flex items-center justify-between gap-3 transition cursor-pointer"
              @click="loadCardIntoEditor(item)"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="text-xs">{{ ELEMENT_META[item.element].emoji }}</span>
                  <span
                    class="px-1.5 py-0.5 rounded text-[10px] font-mono font-black text-zinc-950"
                    :style="{ backgroundColor: RARITY_THEMES[item.rarity].accentHex }"
                  >
                    {{ item.rarity }}
                  </span>
                  <span class="text-[11px] font-mono text-zinc-500">{{ item.cardNo }}</span>
                </div>
                <p class="text-sm font-extrabold text-white truncate mt-1">{{ item.name }}</p>
                <p class="text-[11px] text-zinc-400 truncate">{{ item.title }} · HP {{ item.hp }}</p>
              </div>
              <button
                type="button"
                class="p-2 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
                @click.stop="removeFromBinder(item.id)"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- Footer -->
    <footer class="border-t border-zinc-800/80 bg-zinc-950/90 mt-8">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <p>
          🃏 <strong class="text-white">FurDex v1.1</strong> —
          {{ t('免费开源 · MIT License · 100% 浏览器本地生成，零上传保护兽设隐私', 'Free & Open Source · MIT · 100% Browser-Local') }}
        </p>
        <div class="flex flex-wrap items-center gap-3">
          <a :href="FEEDBACK_URL" target="_blank" rel="noopener noreferrer" class="font-bold text-amber-400 hover:underline">
            💡 {{ t('反馈 / 许愿新卡框', 'Feedback / Wishlist') }}
          </a>
          <span class="text-zinc-700">·</span>
          <a :href="DISCUSSIONS_URL" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 hover:text-white">
            <MessageCircle class="w-3.5 h-3.5" />
            {{ t('晒卡交流区', 'Discussions') }}
          </a>
          <span class="text-zinc-700">·</span>
          <a :href="HUB_URL" target="_blank" rel="noopener noreferrer" class="hover:text-amber-300">
            🐾 {{ t('全部开源项目总站', 'All Furry Apps') }}
          </a>
        </div>
      </div>
    </footer>
  </div>
</template>
