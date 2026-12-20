import { openDB, type IDBPDatabase } from 'idb'
import type { Adjustments, FilterId } from '@/features/adjustments/types'
import type { BackgroundState } from '@/features/background/types'
import type { BrushState, CutoutState, MaskSnapshot } from '@/features/cutout/types'
import type { CropState } from '@/features/editor/transform'
import type { ExportSettings } from '@/features/export/presets'
import type { LoadedImage } from '@/features/import/imageFile'
import type { TemplateState } from '@/features/templates/types'
import { imageBitmapToDataUrl } from '@/lib/canvas'

const DB_NAME = 'joysnap'
const DB_VERSION = 1
const STORE = 'drafts'
const DRAFT_KEY = 'current'

export interface DraftableState {
  source: LoadedImage | null
  crop: CropState
  mask: MaskSnapshot | null
  cutout: CutoutState
  background: BackgroundState
  backgroundImage: ImageBitmap | null
  brush: BrushState
  adjustments: Adjustments
  filterId: FilterId | null
  template: TemplateState
  exportSettings: ExportSettings
}

export const DRAFT_VERSION = 1

export interface DraftRecord {
  version: number
  updatedAt: number
  source: { name: string; mimeType: string; blob: Blob }
  crop: CropState
  mask: MaskSnapshot | null
  cutout: CutoutState
  background: BackgroundState
  backgroundImageDataUrl: string | null
  brush: BrushState
  adjustments: Adjustments
  filterId: FilterId | null
  template: TemplateState
  exportSettings: ExportSettings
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

/** 將目前編輯狀態轉為可持久化的草稿（ImageBitmap 不行，背景圖改存 data URL） */
export function serializeDraft(state: DraftableState): DraftRecord | null {
  if (!state.source) {
    return null
  }

  const cutout: CutoutState = state.mask
    ? { ...state.cutout, status: 'ready', progress: 0, errorCode: null }
    : { ...state.cutout, status: 'idle', progress: 0, errorCode: null, enabled: false }

  return {
    version: DRAFT_VERSION,
    updatedAt: Date.now(),
    source: {
      name: state.source.name,
      mimeType: state.source.mimeType,
      blob: state.source.blob
    },
    crop: state.crop,
    mask: state.mask,
    cutout,
    background: state.background,
    backgroundImageDataUrl: state.backgroundImage
      ? imageBitmapToDataUrl(state.backgroundImage)
      : null,
    brush: state.brush,
    adjustments: state.adjustments,
    filterId: state.filterId,
    template: state.template,
    exportSettings: state.exportSettings
  }
}

export async function saveDraft(draft: DraftRecord): Promise<void> {
  const database = await getDb()
  await database.put(STORE, draft, DRAFT_KEY)
}

export async function loadDraft(): Promise<DraftRecord | null> {
  const database = await getDb()
  const draft = await database.get(STORE, DRAFT_KEY)
  if (!draft) {
    return null
  }
  if (draft.version !== DRAFT_VERSION) {
    await database.delete(STORE, DRAFT_KEY)
    return null
  }
  return draft
}

export async function clearDraft(): Promise<void> {
  const database = await getDb()
  await database.delete(STORE, DRAFT_KEY)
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
