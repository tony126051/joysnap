import { useStore } from 'zustand'
import { create } from 'zustand'
import { temporal, type TemporalState } from 'zundo'
import { DEFAULT_ADJUSTMENTS, type Adjustments, type FilterId } from '@/features/adjustments/types'
import { DEFAULT_BACKGROUND, type BackgroundState } from '@/features/background/types'
import {
  DEFAULT_BRUSH,
  DEFAULT_CUTOUT,
  type BrushState,
  type CutoutState,
  type CutoutStatus,
  type MaskSnapshot
} from '@/features/cutout/types'
import {
  DEFAULT_CROP,
  MAX_SCALE,
  MIN_SCALE,
  type AspectRatio,
  type CropState,
  type MaskShape
} from '@/features/editor/transform'
import { clamp } from '@/lib/math'
import { DEFAULT_EXPORT_SETTINGS, type ExportSettings } from '@/features/export/presets'
import type { LoadedImage } from '@/features/import/imageFile'
import { DEFAULT_TEMPLATE, type TemplateState } from '@/features/templates/types'

interface EditorState {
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
  setSource: (source: LoadedImage) => void
  setAspect: (aspect: AspectRatio) => void
  setScale: (scale: number) => void
  setOffset: (offsetX: number, offsetY: number) => void
  setRotation: (rotation: number) => void
  rotateQuarter: () => void
  flipH: () => void
  flipV: () => void
  resetCrop: () => void
  setMaskShape: (shape: MaskShape) => void
  setMask: (mask: MaskSnapshot | null) => void
  setCutout: (partial: Partial<CutoutState>) => void
  setBackground: (partial: Partial<BackgroundState>) => void
  setBackgroundImage: (image: ImageBitmap | null) => void
  setBrush: (partial: Partial<BrushState>) => void
  setAdjustment: (key: keyof Adjustments, value: number) => void
  resetAdjustments: () => void
  setFilter: (filterId: FilterId | null) => void
  setTemplate: (partial: Partial<TemplateState>) => void
  setExportSettings: (settings: Partial<ExportSettings>) => void
}

type TrackedState = {
  crop: CropState
  mask: MaskSnapshot | null
  adjustments: Adjustments
  filterId: FilterId | null
  cutout: CutoutState
  background: BackgroundState
  template: TemplateState
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
      source: null,
      crop: DEFAULT_CROP,
      mask: null,
      cutout: DEFAULT_CUTOUT,
      background: DEFAULT_BACKGROUND,
      backgroundImage: null,
      brush: DEFAULT_BRUSH,
      adjustments: DEFAULT_ADJUSTMENTS,
      filterId: null,
      template: DEFAULT_TEMPLATE,
      exportSettings: DEFAULT_EXPORT_SETTINGS,

      setSource: (source) => {
        const previous = get()
        previous.source?.bitmap.close()
        previous.backgroundImage?.close()
        set({
          source,
          crop: DEFAULT_CROP,
          mask: null,
          cutout: DEFAULT_CUTOUT,
          background: DEFAULT_BACKGROUND,
          backgroundImage: null,
          brush: DEFAULT_BRUSH,
          adjustments: DEFAULT_ADJUSTMENTS,
          filterId: null,
          template: DEFAULT_TEMPLATE
        })
      },

      setAspect: (aspect) => set((state) => ({ crop: { ...state.crop, aspect } })),

      setScale: (scale) =>
        set((state) => ({
          crop: { ...state.crop, scale: clamp(scale, MIN_SCALE, MAX_SCALE) }
        })),

      setOffset: (offsetX, offsetY) =>
        set((state) => ({
          crop: {
            ...state.crop,
            offsetX: clamp(offsetX, -2, 2),
            offsetY: clamp(offsetY, -2, 2)
          }
        })),

      setRotation: (rotation) =>
        set((state) => ({
          crop: { ...state.crop, rotation: clamp(rotation, -45, 45) }
        })),

      rotateQuarter: () =>
        set((state) => ({
          crop: { ...state.crop, quarterTurns: (state.crop.quarterTurns + 1) % 4 }
        })),

      flipH: () => set((state) => ({ crop: { ...state.crop, flipH: !state.crop.flipH } })),

      flipV: () => set((state) => ({ crop: { ...state.crop, flipV: !state.crop.flipV } })),

      resetCrop: () =>
        set((state) => ({
          crop: {
            ...DEFAULT_CROP,
            aspect: state.crop.aspect,
            maskShape: state.crop.maskShape
          }
        })),

      setMaskShape: (maskShape) => set((state) => ({ crop: { ...state.crop, maskShape } })),

      setMask: (mask) => set({ mask }),

      setCutout: (partial) => set((state) => ({ cutout: { ...state.cutout, ...partial } })),

      setBackground: (partial) =>
        set((state) => ({ background: { ...state.background, ...partial } })),

      setBackgroundImage: (image) => {
        get().backgroundImage?.close()
        set({ backgroundImage: image })
      },

      setBrush: (partial) => set((state) => ({ brush: { ...state.brush, ...partial } })),

      setAdjustment: (key, value) =>
        set((state) => ({ adjustments: { ...state.adjustments, [key]: value } })),

      resetAdjustments: () => set({ adjustments: DEFAULT_ADJUSTMENTS, filterId: null }),

      setFilter: (filterId) => set({ filterId }),

      setTemplate: (partial) => set((state) => ({ template: { ...state.template, ...partial } })),

      setExportSettings: (settings) =>
        set((state) => ({ exportSettings: { ...state.exportSettings, ...settings } }))
    }),
    {
      limit: 20,
      partialize: (state) => {
        const status: CutoutStatus = state.mask ? 'ready' : 'idle'
        return {
          crop: state.crop,
          mask: state.mask,
          adjustments: state.adjustments,
          filterId: state.filterId,
          cutout: {
            ...state.cutout,
            status,
            progress: 0,
            errorCode: null
          },
          background: state.background,
          template: state.template
        }
      },
      // 去背進度等暫時性欄位不應產生歷史紀錄
      equality: (past, current) =>
        past.crop === current.crop &&
        past.mask === current.mask &&
        past.adjustments === current.adjustments &&
        past.filterId === current.filterId &&
        past.background === current.background &&
        past.template === current.template &&
        past.cutout?.enabled === current.cutout?.enabled &&
        past.cutout?.feather === current.cutout?.feather &&
        past.cutout?.edgeShift === current.cutout?.edgeShift &&
        past.cutout?.status === current.cutout?.status
    }
  )
)

export function useTemporalState<T>(selector: (state: TemporalState<TrackedState>) => T): T {
  return useStore(useEditorStore.temporal, selector)
}

let historyTransactionDepth: number | null = null

/** 開始一次互動（拖曳／滾輪）：期間的變更在結束時合併為單一 undo 步驟 */
export function beginHistoryTransaction(): void {
  historyTransactionDepth = useEditorStore.temporal.getState().pastStates.length
}

export function endHistoryTransaction(): void {
  if (historyTransactionDepth === null) {
    return
  }
  const temporal = useEditorStore.temporal.getState()
  const pastStates = temporal.pastStates.slice(0, historyTransactionDepth + 1)
  useEditorStore.temporal.setState({ pastStates, futureStates: [] })
  historyTransactionDepth = null
}

export function undoHistory(): void {
  useEditorStore.temporal.getState().undo()
}

export function redoHistory(): void {
  useEditorStore.temporal.getState().redo()
}

export function clearHistory(): void {
  useEditorStore.temporal.getState().clear()
}

/** 供 HistorySlider 等通用元件注入的 history 行為 */
export const historyTransactionHandlers = {
  onInteractionStart: beginHistoryTransaction,
  onInteractionEnd: endHistoryTransaction
}
