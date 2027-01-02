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
import { computed, nextTick, reactive, ref, watch } from 'vue'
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
  decodeStudioCardFromToken,
  ELEMENT_META,
  generateHybridCard,
  HYBRID_SPECIES_LIST,
  mergeCards,
  parseBinderJson,
  RARITY_THEMES,
  resolveCardArtUrl,
  serializeBinderJson,
  newCard,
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
  let card = newCard(isZh.value)
  let viewOnly = false
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search)
    if (params.get('view') === '1') viewOnly = true
    const sm = window.location.hash.match(/studio=([A-Za-z0-9_-]+)/)
    if (sm?.[1]) {
      const studioCard = decodeStudioCardFromToken(sm[1], isZh.value)
      if (studioCard) card = studioCard
    } else {
      const m = window.location.hash.match(/c=([A-Za-z0-9_-]+)/)
      if (m?.[1]) {
        const decoded = decodeCardFromToken(m[1])
        if (decoded) card = decoded
      }
    }
  }
  return { card, viewOnly }
}

function loadBinder(): FurDexCard[] {
  try {
    const raw = localStorage.getItem(BINDER_STORAGE_KEY)
    if (raw) {
      const parsed = parseBinderJson(raw)
      if (parsed) return parsed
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
const selected = ref<string[]>([])
const pendingCards = ref<FurDexCard[] | null>(null)
const previous = ref<FurDexCard[] | null>(null)
const binderStatus = ref('')
const includeContact = ref(false)
const includeExchangeContacts = ref(false)
const printContact = ref(false)
const mixedPrintContacts = ref(false)
const shareText = ref('')
const processing = ref(false)
const sheetBusy = ref(false)
const dialog = ref<HTMLDialogElement | null>(null)
const picturedCount = computed(() => binder.value.filter(c => c.customArtUrl).length)
const selectedCards = computed(() => selected.value
  .map(id => binder.value.find(c => c.id === id))
  .filter((c): c is FurDexCard => !!c))
const incomingNew = computed(() => pendingCards.value?.filter(c => !binder.value.some(old => old.id === c.id)).length || 0)
const picturedIncoming = computed(() => pendingCards.value?.filter(c => c.customArtUrl).length || 0)
function snapshotOf(c: FurDexCard): FurDexCard {
  return { ...c, stats: { ...c.stats }, skills: [{ ...c.skills[0] }, { ...c.skills[1] }] }
}
function setSelection(id: string) {
  if (selected.value.includes(id)) selected.value = selected.value.filter(x => x !== id)
  else if (selected.value.length < 9) selected.value.push(id)
}
function undoChange() {
  if (!previous.value) return
  binder.value = previous.value
  previous.value = null
  selected.value = []
  binderStatus.value = t('已撤销上次修改。', 'Undid the last change.')
}

watch(
  binder,
  (list) => {
    try {
      localStorage.setItem(BINDER_STORAGE_KEY, serializeBinderJson(list))
    } catch {
      binderStatus.value = t('自动保存失败，请先手动备份。', 'Autosave failed. Download a backup first.')
    }
  },
  { deep: true },
)

const rarityKeys = Object.keys(RARITY_THEMES) as CardRarity[]
const elementKeys = Object.keys(ELEMENT_META) as CardElement[]
const resolvedArt = computed(() => resolveCardArtUrl(card, import.meta.env.BASE_URL))

let artVersion = 0
function loadCardIntoEditor(src: FurDexCard) {
  artVersion++
  includeContact.value = printContact.value = false
  Object.assign(card, { customArtUrl: undefined, studioPortrait: undefined }, snapshotOf(src))
  shareText.value = ''
  isFlipped.value = false
}

const priorDraft = ref<FurDexCard>()
function switchExample(next: FurDexCard) {
  const previous = snapshotOf(card)
  loadCardIntoEditor(next)
  priorDraft.value = previous
}

function inspectCard(c: FurDexCard) {
  loadCardIntoEditor(c)
  if (matchMedia('(max-width: 1023px)').matches) window.scrollTo({ top: 0 })
}

async function onUploadCustomArt(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || processing.value) return
  const version = ++artVersion
  processing.value = true
  try {
    const { prepareArt } = await import('./core/binderArchive')
    const data = await prepareArt(file)
    if (version !== artVersion) return
    card.artPresetKey = 'custom'
    card.customArtUrl = data
    savedNotice.value = t('图片已在本机缩放。收藏后请到图鉴导出含图备份。', 'Resized locally. Save to your binder, then back up with art.')
  } catch {
    if (version === artVersion) savedNotice.value = t('无法处理此图片，请尝试较小的 PNG、JPG 或 WebP。', 'Please try a smaller PNG, JPEG or WebP.')
  } finally {
    processing.value = false
  }
}

function summonHybrid() {
  const fused = generateHybridCard(speciesA.value, speciesB.value)
  loadCardIntoEditor(fused)
  savedNotice.value = t(`🧬 基因融合成功！召唤出 ${fused.rarity} 闪卡「${fused.name}」`, `🧬 Fused ${fused.rarity} card "${fused.name}"!`)
  setTimeout(() => (savedNotice.value = ''), 2800)
}

function saveToBinder(asCopy = false) {
  if (processing.value) return
  if (!card.name.trim()) {
    savedNotice.value = t('请先给卡片取名。', 'Name your card first.')
    return
  }
  const snapshot = snapshotOf(card)
  const index = asCopy ? -1 : binder.value.findIndex(c => c.id === snapshot.id)
  if (index < 0 && binder.value.length >= 500) {
    savedNotice.value = t('图鉴已满，请先备份或移除不需要的卡。', 'Binder full. Back up and remove unwanted cards first.')
    return
  }
  if (asCopy) {
    snapshot.id = 'copy-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7)
    card.id = snapshot.id
  }
  previous.value = [...binder.value]
  if (index >= 0) binder.value[index] = snapshot
  else binder.value.unshift(snapshot)
  savedNotice.value = t('已收入图鉴。', 'Saved to binder.')
  binderStatus.value = ''
}

function removeFromBinder(id: string) {
  previous.value = [...binder.value]
  binder.value = binder.value.filter(c => c.id !== id)
  selected.value = selected.value.filter(s => s !== id)
  binderStatus.value = t('卡片已移除，可撤销。', 'Card removed. Undo available.')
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
  const canvas = renderCardBackCanvas(publicCard(card, printContact.value), isZh.value)
  printContact.value = false
  canvas.toBlob((blob) => {
    if (!blob) return
    const safe = (card.name || 'FurDex').replace(/[\\/:*?"<>|\s]+/g, '_')
    triggerDownload(blob, `${safe}_Back_Profile_300DPI.png`)
  }, 'image/png')
}

async function downloadA4Sheet(side: 'front' | 'back', mixed = false) {
  if (sheetBusy.value || processing.value) return
  const source = snapshotOf(card)
  const allow = mixed ? mixedPrintContacts.value : printContact.value
  const cards = (mixed ? selectedCards.value.map(snapshotOf) : Array.from({ length: 9 }, () => source))
    .map(c => publicCard(c, side === 'back' && allow))
  if (!cards.length) return
  if (side === 'back') {
    if (mixed) mixedPrintContacts.value = false
    else printContact.value = false
  }
  sheetBusy.value = true
  binderStatus.value = savedNotice.value = t('正在本地拼版，请稍等…', 'Rendering sheet locally…')
  let sheet: HTMLCanvasElement | undefined
  try {
    sheet = await renderA4NineUpSheetCanvas(cards, c => resolveCardArtUrl(c, import.meta.env.BASE_URL), side, isZh.value)
    const png = await new Promise<Blob>((resolve, reject) => sheet!.toBlob(b => b ? resolve(b) : reject(), 'image/png'))
    const safe = mixed ? 'FurDex-' + cards.length : (source.name || 'FurDex').replace(/[\\/:*?"<>|\s]+/g, '_')
    triggerDownload(png, safe + '_A4_' + (side === 'front' ? 'Front' : 'Back_Mirrored') + '_300DPI.png')
    binderStatus.value = savedNotice.value = t('A4 图片已生成。请按 A4 整页原比例、长边翻转试印。', 'A4 image ready. Test at A4 page size, duplex long edge.')
  } catch {
    binderStatus.value = savedNotice.value = t('拼版失败，请检查图片或减少卡片数量。', 'Sheet failed. Check the images or use fewer cards.')
  } finally {
    if (sheet) sheet.width = sheet.height = 1
    sheetBusy.value = false
  }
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

function publicCard(c: FurDexCard, allowed: boolean) {
  return { ...c, socialHandle: allowed ? c.socialHandle : '' }
}
watch([activeTab, selected, binder], () => {
  includeExchangeContacts.value = mixedPrintContacts.value = false
}, { deep: true })
watch(() => card.socialHandle, () => { includeContact.value = printContact.value = false })
watch([card, includeContact], () => { shareText.value = ''; copiedShare.value = false }, { deep: true })

async function copyShareLink() {
  const baseUrl = window.location.origin + window.location.pathname
  const url = buildCardShareUrl(baseUrl, publicCard(card, includeContact.value), true)
  if (url.split('#c=')[1].length > 6000) {
    savedNotice.value = t('资料太长，请精简文字或改用图鉴文件。', 'Shorten the text or send a binder file.')
    return
  }
  try {
    await navigator.clipboard.writeText(url)
    copiedShare.value = true
    setTimeout(() => (copiedShare.value = false), 2200)
  } catch {
    shareText.value = url
  }
}

function exchange() {
  const cards = selectedCards.value.length ? selectedCards.value : binder.value
  const json = serializeBinderJson(cards.map(c => publicCard(c, includeExchangeContacts.value)))
  includeExchangeContacts.value = false
  triggerDownload(new Blob([json], { type: 'application/json' }), 'FurDex_Exchange_' + cards.length + '.json')
}

async function backup() {
  processing.value = true
  try {
    const { buildArchive } = await import('./core/binderArchive')
    const cards = selectedCards.value.length ? selectedCards.value : binder.value
    const json = buildArchive(cards)
    triggerDownload(new Blob([json], { type: 'application/json' }), 'FurDex_Private_' + cards.length + '.json')
    binderStatus.value = t('已生成含图备份，可能含联系信息，请妥善保管。', 'Private backup ready. Keep the file and contacts safe.')
  } catch {
    binderStatus.value = t('备份超过 16 MB 或插画无效。可分批选择卡片备份。', 'Over 16 MB or invalid art. Select fewer cards and back up in batches.')
  } finally {
    processing.value = false
  }
}

async function onImportBinderJson(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || processing.value) return
  processing.value = true
  try {
    const { openArchive, MAX_FILE } = await import('./core/binderArchive')
    if (file.size > MAX_FILE) throw new Error('size')
    const cards = await openArchive(await file.text())
    pendingCards.value = cards
    await nextTick()
    dialog.value?.showModal()
  } catch {
    binderStatus.value = t('文件无效、重复编号或超过限制，原图鉴未改动。', 'Invalid, duplicate or oversized file. Binder unchanged.')
  } finally {
    processing.value = false
  }
}

function clearImportPreview() {
  // A close event can arrive after a new file has already opened the same dialog.
  if (!dialog.value?.open && !processing.value) pendingCards.value = null
}

function importCards(replace: boolean) {
  const incoming = pendingCards.value
  if (!incoming) return
  const next = replace ? incoming : mergeCards(binder.value, incoming)
  if (next.length > 500) return
  previous.value = binder.value
  binder.value = next
  selected.value = []
  binderStatus.value = t('图鉴已更新。下次修改前可撤销。', 'Binder updated. Undo before the next edit.')
  dialog.value?.close()
}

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
              <span class="hidden sm:inline text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 rounded-md">
                v1.2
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
            <span class="hidden sm:inline">{{ t('全屏赏卡模式', '3D Showcase') }}</span>
            <span class="sm:hidden">{{ t('赏卡', 'View') }}</span>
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
            class="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200"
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
          class="relative rounded-3xl border border-zinc-800 bg-[radial-gradient(ellipse_at_top,#1e1b4b_0%,#09090b_72%)] py-6 px-2 sm:py-8 flex flex-col items-center gap-5 overflow-hidden"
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
              data-save :disabled="processing" @click="saveToBinder()"
            >
              <BookmarkPlus class="w-3.5 h-3.5 text-emerald-400" />
              {{ t('收入我的图鉴册', 'Save to Binder') }}
            </button>
            <button type="button" class="dex-btn" :disabled="processing" data-save-copy @click="saveToBinder(true)">{{ t('另存为新卡', 'Save a copy') }}</button>
          </div>
          <p class="text-xs text-zinc-300 text-center" v-if="card.customArtUrl">
            {{ t('上传的图片只在本页保留。收藏后请到图鉴导出含图备份。', 'Uploaded art lasts for this session. Save and back up your binder before reloading.') }}
          </p>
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
              data-save-back @click="downloadBackPng"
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
              :disabled="sheetBusy || processing" @click="downloadA4Sheet('front')"
            >
              <Download class="w-4 h-4" />
              {{ t('A4 九宫格正面拼版', 'A4 9-Up Front') }}
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-600/20 border border-sky-500/40 hover:bg-sky-600/30 text-sky-200 text-xs font-extrabold transition cursor-pointer"
              :disabled="sheetBusy || processing" @click="downloadA4Sheet('back')"
            >
              <Download class="w-4 h-4" />
              {{ t('A4 镜像背面拼版', 'A4 9-Up Back') }}
            </button>
          </div>
          <label class="text-xs text-zinc-300 flex items-center gap-2 justify-center">
            <input type="checkbox" v-model="printContact" data-print-contact />
            {{ t('下一次导出卡背时附上社媒账号（单张或同卡 A4）', 'Include handle on next back export (single or repeated A4)') }}
          </label>
          <label class="text-xs text-zinc-300 flex items-center gap-2 justify-center">
            <input type="checkbox" v-model="includeContact" data-contact />
            {{ t('仅在这张卡的分享链接中附上社媒账号', 'Include this social handle in the card link') }}
          </label>
          <p class="text-xs text-zinc-400 text-center">{{ t('分享链接保留卡片文字和署名，上传的图以默认图替代。', 'Links keep text and credits. Uploaded art is replaced by default art.') }}</p>
          <input v-if="shareText" aria-label="Copy URL" readonly :value="shareText" @focus="($event.target as HTMLInputElement).select()" class="w-full p-2 bg-zinc-950 text-xs" />
          <p class="text-[11px] text-zinc-500 text-center">
            {{ t('单张设计尺寸 63 × 88 mm，A4 背面镜像对位。请用实际尺寸、长边翻转试印。', 'Designed for 63 × 88 mm. Test A4 at actual size and flip on the long edge.') }}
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
            data-binder @click="activeTab = 'binder'"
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
                :disabled="processing" @click="photoInputRef?.click()"
              >
                <ImagePlus class="w-3.5 h-3.5" />
                {{ t('上传自己的毛片 / 兽设图', 'Upload Fursuit / OC Art') }}
              </button>
              <input ref="photoInputRef" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" class="hidden" @change="onUploadCustomArt" />
            </div>
            <div class="flex flex-wrap gap-2 items-center text-xs">
              <button class="dex-btn" type="button" data-fresh :disabled="processing" @click="switchExample(newCard(isZh))">{{ t('新建卡片', 'New card') }}</button>
              <button v-if="priorDraft" class="dex-btn" type="button" data-prior :disabled="processing" @click="switchExample(priorDraft)">{{ t('切回上一张', 'Previous draft') }}</button>
              <span class="text-zinc-400">{{ t('点下方示例才会加载样片', 'Select a sample to load its photo') }}</span>
            </div>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="sc in STARTER_CARDS"
                :key="sc.id"
                type="button"
                class="px-3 py-2 rounded-xl border text-left text-xs font-bold transition cursor-pointer truncate"
                :class="card.id === sc.id ? 'border-amber-400 bg-amber-500/15 text-amber-200' : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500'"
                :disabled="processing" :data-sample="sc.id" @click="switchExample(sc)"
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
              <input v-model="card.name" data-name type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white font-bold focus:border-amber-400 focus:outline-none" />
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
              <input v-model="card.socialHandle" data-social type="text" class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white" />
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
                {{ t('点击卡片可编辑。浏览器只自动保存文字和内置图案，图片需手动备份。', 'Open a card to edit. Only text and built-in art are saved automatically.') }}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" class="dex-btn" @click="binderInputRef?.click()" :disabled="processing">
                <Upload class="w-4 h-4" />{{ t('导入文件', 'Import') }}
              </button>
              <button v-if="previous" class="dex-btn" type="button" @click="undoChange" data-undo>
                {{ t('撤销上次修改', 'Undo change') }}
              </button>
              <input ref="binderInputRef" type="file" accept=".json,application/json" class="hidden" @change="onImportBinderJson" />
            </div>
          </div>
          <div class="rounded-xl bg-zinc-950 border border-zinc-800 p-3 space-y-3 text-xs">
            <div class="flex items-center gap-2 flex-wrap">
              <strong class="text-amber-200">{{ selected.length ? t('已选 ' + selected.length + ' 张', selected.length + ' selected') : t('全部 ' + binder.length + ' 张', 'All ' + binder.length) }}</strong>
              <button type="button" class="underline text-zinc-300" v-if="selected.length" @click="selected = []" data-clear>{{ t('清空选择', 'Clear selection') }}</button>
            </div>
            <div class="flex gap-2 flex-wrap">
              <button type="button" class="dex-btn" data-exchange :disabled="processing || !binder.length" @click="exchange">
                {{ t('交换文字资料', 'Exchange text') }}
              </button>
              <button type="button" class="dex-btn text-amber-200" data-archive :disabled="processing || !binder.length" @click="backup">
                <Download class="w-4 h-4" />{{ t('含图备份', 'Back up with art') }}
              </button>
            </div>
            <p class="text-zinc-300 leading-relaxed">
              {{ t('交换文件不含上传的图片，保留装师与摄影署名。含图备份保留联系信息，每份上限 16 MB。', 'Exchanges omit uploaded art and retain credits. Private backups include contacts. Max 16 MB per file.') }}
            </p>
            <label class="flex items-center gap-2"><input type="checkbox" v-model="includeExchangeContacts" data-binder-contact />
              {{ t('这次交换附上 ' + (selectedCards.length || binder.length) + ' 张卡的社媒账号', 'Include handles for ' + (selectedCards.length || binder.length) + ' cards in this exchange') }}
            </label>
            <p v-if="picturedCount" class="text-amber-200" role="status">
              {{ t('有 ' + picturedCount + ' 张上传的图片只留在本页。刷新前请导出含图备份。', picturedCount + ' uploaded artworks are session-only. Back up before reloading.') }}
            </p>
            <div class="border-t border-zinc-800 pt-3 space-y-2">
              <strong>{{ t('混合拼版 · 按勾选顺序排列，最多 9 张', 'Mixed A4 · Pick up to 9 in order') }}</strong>
              <div class="flex flex-wrap gap-2">
                <button class="dex-btn" data-mixed-front :disabled="!selected.length || sheetBusy" @click="downloadA4Sheet('front', true)">{{ t('A4 正面', 'A4 Front') }}</button>
                <button class="dex-btn" data-mixed-back :disabled="!selected.length || sheetBusy" @click="downloadA4Sheet('back', true)">{{ t('A4 对位背面', 'A4 Back') }}</button>
              </div>
              <label class="flex items-center gap-2"><input type="checkbox" v-model="mixedPrintContacts" data-mixed-contact :disabled="!selected.length || sheetBusy" />
                {{ t('下次导出这 ' + selected.length + ' 张卡的背面时附上社媒账号', 'Include handles on next mixed back sheet (' + selected.length + ')') }}
              </label>
              <p class="text-zinc-400">{{ t('卡背默认隐藏社媒账号。正背两次导出请保持勾选顺序，按 A4 实际大小、长边翻转试印。', 'Handles hidden by default. Keep selection order for both sides. Test A4 at actual size, flipping on the long edge.') }}</p>
            </div>
            <p v-if="binderStatus" class="font-semibold text-amber-200" role="status" data-binder-status>{{ binderStatus }}</p>
          </div>
          <dialog ref="dialog" @close="clearImportPreview" class="dex-dialog" aria-labelledby="importTitle">
            <div class="p-5 space-y-4" v-if="pendingCards">
              <h3 class="font-bold" id="importTitle">{{ t('检查图鉴文件', 'Review import') }}</h3>
              <p class="text-sm">{{ t('现有 ' + binder.length + ' 张，文件中有 ' + pendingCards.length + ' 张（含图 ' + picturedIncoming + ' 张）。', binder.length + ' existing, ' + pendingCards.length + ' incoming (' + picturedIncoming + ' with artwork).') }}</p>
              <p class="text-xs text-zinc-300 break-words">{{ pendingCards.slice(0, 4).map(c => c.name).join(' · ') }}</p>
              <p class="text-xs text-zinc-300">{{ t('追加会跳过同一张卡。恢复整册会替换现有图鉴，下一次修改前可撤销。', 'Append skips existing IDs. Restore replaces the entire binder. Undo before the next edit.') }}</p>
              <div class="flex flex-wrap gap-2">
                <button class="dex-btn" data-cancel @click="dialog?.close()" autofocus>{{ t('取消', 'Cancel') }}</button>
                <button class="dex-btn" data-merge :disabled="!incomingNew || binder.length + incomingNew > 500" @click="importCards(false)">{{ t('仅追加 ' + incomingNew + ' 张新卡', 'Append ' + incomingNew + ' new') }}</button>
                <button class="dex-btn text-amber-300" data-restore @click="importCards(true)">{{ t('替换整册', 'Replace binder') }}</button>
              </div>
            </div>
          </dialog>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="item in binder"
              :key="item.id"
              class="rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-amber-400/70 p-3.5 flex items-center justify-between gap-3 transition cursor-pointer"
              data-binder-item
            >
              <label class="flex gap-1 items-center text-xs text-amber-300 cursor-pointer px-1">
                <input type="checkbox" data-pick :aria-label="t('选择 ', 'Select ') + item.name" :checked="selected.includes(item.id)"
                  :disabled="selected.length >= 9 && !selected.includes(item.id)" @change="setSelection(item.id)" />
                {{ selected.includes(item.id) ? selected.indexOf(item.id) + 1 : '' }}
              </label>
              <button type="button" class="min-w-0 flex-1 text-left" @click="inspectCard(item)" data-open-card>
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
                <span class="block text-sm font-extrabold text-white truncate mt-1">{{ item.customArtUrl ? '▧ ' : '' }}{{ item.name }}</span>
                <span class="block text-[11px] text-zinc-400 truncate">{{ item.title }} · HP {{ item.hp }}</span>
              </button>
              <button
                type="button"
                class="p-2 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
                :aria-label="t('移除 ', 'Remove ') + item.name" @click.stop="removeFromBinder(item.id)"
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
          🃏 <strong class="text-white">FurDex v1.2.1</strong> —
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
