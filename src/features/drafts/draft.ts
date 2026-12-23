import { openDB, type IDBPDatabase } from 'idb'
import {
  DEFAULT_ADJUSTMENTS,
  type Adjustments,
  type FilterId
} from '@/features/adjustments/types'
import { normalizeBackground, type BackgroundState } from '@/features/background/types'
import type { BrushState, CutoutState, MaskSnapshot } from '@/features/cutout/types'
import type { CropState } from '@/features/editor/transform'
import type { ExportSettings } from '@/features/export/presets'
import type { LoadedImage } from '@/features/import/imageFile'
import { DEFAULT_REDEYE_INTENSITY, type LocalMask } from '@/features/masks/types'
import { imageBitmapToDataUrl } from '@/lib/canvas'
import { clamp } from '@/lib/math'

const DB_NAME = 'joysnap'
const DB_VERSION = 1
const STORE = 'drafts'
const LEGACY_DRAFT_KEY = 'current'
const ACTIVE_DRAFT_KEY = 'joysnap-active-draft'

export interface DraftableState {
  source: LoadedImage | null
  crop: CropState
  mask: MaskSnapshot | null
  localMasks: LocalMask[]
  cutout: CutoutState
  background: BackgroundState
  backgroundImage: ImageBitmap | null
  brush: BrushState
  adjustments: Adjustments
  filterId: FilterId | null
  exportSettings: ExportSettings
}

export const DRAFT_VERSION = 7

export interface DraftRecord {
  id: string
  name: string
  version: number
  updatedAt: number
  source: { name: string; mimeType: string; blob: Blob }
  crop: CropState
  mask: MaskSnapshot | null
  localMasks: LocalMask[]
  cutout: CutoutState
  background: BackgroundState
  backgroundImageDataUrl: string | null
  brush: BrushState
  adjustments: Adjustments
  filterId: FilterId | null
  exportSettings: ExportSettings
}

export interface DraftSummary {
  id: string
  name: string
  updatedAt: number
  sourceName: string
}

interface DraftDB {
  drafts: { key: string; value: DraftRecord }
}

let dbPromise: Promise<IDBPDatabase<DraftDB>> | null = null

function getDb(): Promise<IDBPDatabase<DraftDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DraftDB>(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(STORE)) {
          database.createObjectStore(STORE)
        }
      }
    })
  }
  return dbPromise
}

export function getActiveDraftId(): string | null {
  return localStorage.getItem(ACTIVE_DRAFT_KEY)
}

export function setActiveDraftId(id: string | null): void {
  if (id) {
    localStorage.setItem(ACTIVE_DRAFT_KEY, id)
  } else {
    localStorage.removeItem(ACTIVE_DRAFT_KEY)
  }
}

/** 開始一個新草稿（後續 autosave 會寫入這個 id） */
export function beginDraft(): string {
  const id = crypto.randomUUID()
  setActiveDraftId(id)
  return id
}

/** 將目前編輯狀態轉為可持久化的草稿（ImageBitmap 不行，背景圖改存 data URL） */
export function serializeDraft(
  state: DraftableState,
  id: string,
  name: string
): DraftRecord | null {
  if (!state.source) {
    return null
  }

  const cutout: CutoutState = state.mask
    ? { ...state.cutout, status: 'ready', progress: 0, errorCode: null }
    : { ...state.cutout, status: 'idle', progress: 0, errorCode: null, enabled: false }

  return {
    id,
    name: name.trim() || state.source.name,
    version: DRAFT_VERSION,
    updatedAt: Date.now(),
    source: {
      name: state.source.name,
      mimeType: state.source.mimeType,
      blob: state.source.blob
    },
    crop: state.crop,
    mask: state.mask,
    localMasks: state.localMasks,
    cutout,
    background: state.background,
    backgroundImageDataUrl: state.backgroundImage
      ? imageBitmapToDataUrl(state.backgroundImage)
      : null,
    brush: state.brush,
    adjustments: state.adjustments,
    filterId: state.filterId,
    exportSettings: state.exportSettings
  }
}

/** 舊版只有單一 'current' 草稿；補上 id／name 後搬到以 id 為 key 的新配置 */
async function normalizeDrafts(database: IDBPDatabase<DraftDB>): Promise<void> {
  const keys = await database.getAllKeys(STORE)
  for (const key of keys) {
    const record = await database.get(STORE, key)
    if (!record) {
      continue
    }
    const id = key === LEGACY_DRAFT_KEY ? crypto.randomUUID() : (record.id ?? String(key))
    const normalized: DraftRecord = {
      ...record,
      id,
      name: record.name || record.source.name
    }
    if (id !== key) {
      await database.put(STORE, normalized, id)
      await database.delete(STORE, key)
    } else if (record.id !== id || record.name !== normalized.name) {
      await database.put(STORE, normalized, id)
    }
  }
}

function normalizeLocalMask(mask: LocalMask): LocalMask {
  if (mask.type !== 'redeye') {
    return mask
  }
  // 紅眼強度是 v7 的 additive 欄位：舊 v7 草稿缺漏或非有限數時補預設值，有限數 clamp 0–100，不升版
  const intensity = (mask as { redeyeIntensity?: unknown }).redeyeIntensity
  if (typeof intensity !== 'number' || !Number.isFinite(intensity)) {
    return { ...mask, redeyeIntensity: DEFAULT_REDEYE_INTENSITY }
  }
  const clamped = clamp(intensity, 0, 100)
  return clamped === intensity ? mask : { ...mask, redeyeIntensity: clamped }
}

/** 舊版草稿缺欄位（例如 background.galleryId、redeye.redeyeIntensity）時，補上預設值 */
export function normalizeDraft(record: DraftRecord): DraftRecord {
  return {
    ...record,
    background: normalizeBackground(record.background),
    localMasks: record.localMasks.map(normalizeLocalMask),
    adjustments: normalizeAdjustments(record.adjustments)
  }
}

/** 舊 v7 草稿缺 tint/skinTone 時補 0，非有限數（NaN/Infinity）補 0，超出範圍 clamp；DRAFT_VERSION 維持 7 */
export function normalizeAdjustments(adjustments: Adjustments): Adjustments {
  const merged: Adjustments = { ...DEFAULT_ADJUSTMENTS, ...adjustments }

  const sanitize = (key: 'temperature' | 'tint' | 'skinTone', min: number, max: number): void => {
    let value = merged[key]
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      value = DEFAULT_ADJUSTMENTS[key]
    }
    merged[key] = clamp(value, min, max)
  }

  sanitize('temperature', -100, 100)
  sanitize('tint', -100, 100)
  sanitize('skinTone', 0, 100)

  return merged
}

export async function saveDraft(draft: DraftRecord): Promise<void> {
  const database = await getDb()
  await database.put(STORE, draft, draft.id)
  setActiveDraftId(draft.id)
}

export async function listDrafts(): Promise<DraftSummary[]> {
  const database = await getDb()
  await normalizeDrafts(database)
  const records = await database.getAll(STORE)
  const drafts: DraftSummary[] = []
  for (const record of records) {
    if (record.version !== DRAFT_VERSION) {
      await database.delete(STORE, record.id)
      continue
    }
    drafts.push({
      id: record.id,
      name: record.name,
      updatedAt: record.updatedAt,
      sourceName: record.source.name
    })
  }
  return drafts.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function loadDraft(id: string): Promise<DraftRecord | null> {
  const database = await getDb()
  await normalizeDrafts(database)
  const draft = await database.get(STORE, id)
  if (!draft) {
    return null
  }
  if (draft.version !== DRAFT_VERSION) {
    await database.delete(STORE, id)
    return null
  }
  return normalizeDraft(draft)
}

/** 優先用上次開啟的草稿，否則取最近更新的一筆 */
export async function loadLatestDraft(): Promise<DraftRecord | null> {
  const drafts = await listDrafts()
  const activeId = getActiveDraftId()
  const chosen = (activeId ? drafts.find((draft) => draft.id === activeId) : null) ?? drafts[0]
  if (!chosen) {
    setActiveDraftId(null)
    return null
  }
  return loadDraft(chosen.id)
}

export async function deleteDraft(id: string): Promise<void> {
  const database = await getDb()
  await database.delete(STORE, id)
  if (getActiveDraftId() === id) {
    setActiveDraftId(null)
  }
}

export async function clearDrafts(): Promise<void> {
  const database = await getDb()
  await database.clear(STORE)
  setActiveDraftId(null)
}

export interface MaterializedDraft {
  source: LoadedImage
  backgroundImage: ImageBitmap | null
}

export async function materializeDraft(draft: DraftRecord): Promise<MaterializedDraft> {
  const bitmap = await createImageBitmap(draft.source.blob)
  const source: LoadedImage = {
    name: draft.source.name,
    mimeType: draft.source.mimeType,
    blob: draft.source.blob,
    bitmap,
    width: bitmap.width,
    height: bitmap.height
  }

  let backgroundImage: ImageBitmap | null = null
  if (draft.backgroundImageDataUrl) {
    const response = await fetch(draft.backgroundImageDataUrl)
    backgroundImage = await createImageBitmap(await response.blob())
  }

  return { source, backgroundImage }
}
