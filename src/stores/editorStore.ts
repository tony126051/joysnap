import { useStore } from 'zustand'
import { create } from 'zustand'
import { temporal, type TemporalState } from 'zundo'
import {
  DEFAULT_ADJUSTMENTS,
  type Adjustments,
  type FilterId,
  type NumericAdjustmentKey
} from '@/features/adjustments/types'
import type { ColorGradeChannel, ColorGradeKey } from '@/features/adjustments/colorGrade'
import type { CurveChannel, CurvePoint } from '@/features/adjustments/curve'
import type { ColorRange, HslBand } from '@/features/adjustments/hsl'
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
import {
  createMask,
  DEFAULT_MASK_BRUSH,
  MAX_MASK_BRUSH_SIZE,
  type LocalMask,
  type LocalMaskAdjustmentKey,
  type LocalMaskType,
  type MaskBrushState
} from '@/features/masks/types'

interface EditorState {
  source: LoadedImage | null
  crop: CropState
  mask: MaskSnapshot | null
  localMasks: LocalMask[]
  selectedMaskId: string | null
  cutout: CutoutState
  background: BackgroundState
  backgroundImage: ImageBitmap | null
  brush: BrushState
  maskBrush: MaskBrushState
  compositionGuide: boolean
  adjustments: Adjustments
  filterId: FilterId | null
  exportSettings: ExportSettings
  setSource: (source: LoadedImage) => void
  replaceSource: (source: LoadedImage) => void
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
  addMask: (type: LocalMaskType) => void
  removeMask: (id: string) => void
  selectMask: (id: string | null) => void
  updateMask: (id: string, partial: Partial<LocalMask>) => void
  updateMaskGeometry: (id: string, partial: Partial<Record<string, number>>) => void
  setMaskData: (id: string, data: Uint8Array) => void
  setRedeyeIntensity: (id: string, value: number) => void
  setMaskAdjustment: (id: string, key: LocalMaskAdjustmentKey, value: number) => void
  setMaskBrush: (partial: Partial<MaskBrushState>) => void
  setCompositionGuide: (enabled: boolean) => void
  setCutout: (partial: Partial<CutoutState>) => void
  setBackground: (partial: Partial<BackgroundState>) => void
  setBackgroundImage: (image: ImageBitmap | null) => void
  setBrush: (partial: Partial<BrushState>) => void
  setAdjustment: (key: NumericAdjustmentKey, value: number) => void
  resetAdjustments: () => void
  applyAutoWhiteBalance: (temperature: number, tint: number) => void
  setFilter: (filterId: FilterId | null) => void
  setCurve: (channel: CurveChannel, points: CurvePoint[]) => void
  setHsl: (range: ColorRange, partial: Partial<HslBand>) => void
  setColorGrade: (channel: ColorGradeKey, partial: Partial<ColorGradeChannel>) => void
  setExportSettings: (settings: Partial<ExportSettings>) => void
}

type TrackedState = {
  crop: CropState
  mask: MaskSnapshot | null
  localMasks: LocalMask[]
  adjustments: Adjustments
  filterId: FilterId | null
  cutout: CutoutState
  background: BackgroundState
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
      source: null,
      crop: DEFAULT_CROP,
      mask: null,
      localMasks: [],
      selectedMaskId: null,
      cutout: DEFAULT_CUTOUT,
      background: DEFAULT_BACKGROUND,
      backgroundImage: null,
      brush: DEFAULT_BRUSH,
      maskBrush: DEFAULT_MASK_BRUSH,
      compositionGuide: false,
      adjustments: DEFAULT_ADJUSTMENTS,
      filterId: null,
      exportSettings: DEFAULT_EXPORT_SETTINGS,

      setSource: (source) => {
        const previous = get()
        previous.source?.bitmap.close()
        previous.backgroundImage?.close()
        set({
          source,
          crop: DEFAULT_CROP,
          mask: null,
          localMasks: [],
          selectedMaskId: null,
          cutout: DEFAULT_CUTOUT,
          background: DEFAULT_BACKGROUND,
          backgroundImage: null,
          brush: DEFAULT_BRUSH,
          maskBrush: DEFAULT_MASK_BRUSH,
          compositionGuide: false,
          adjustments: DEFAULT_ADJUSTMENTS,
          filterId: null
        })
      },

      // 重新解碼 RAW 時保留所有編輯
      replaceSource: (source) => {
        get().source?.bitmap.close()
        set({ source })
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

      addMask: (type) => {
        const mask = createMask(type, crypto.randomUUID(), get().crop.aspect)
        set((state) => ({
          localMasks: [...state.localMasks, mask],
          selectedMaskId: mask.id
        }))
      },

      removeMask: (id) =>
        set((state) => ({
          localMasks: state.localMasks.filter((mask) => mask.id !== id),
          selectedMaskId: state.selectedMaskId === id ? null : state.selectedMaskId
        })),

      selectMask: (id) => set({ selectedMaskId: id }),

      updateMask: (id, partial) =>
        set((state) => ({
          localMasks: state.localMasks.map((mask) =>
            mask.id === id ? ({ ...mask, ...partial } as LocalMask) : mask
          )
        })),

      updateMaskGeometry: (id, partial) =>
        set((state) => ({
          localMasks: state.localMasks.map((mask) =>
            mask.id === id
              ? ({ ...mask, geometry: { ...mask.geometry, ...partial } } as LocalMask)
              : mask
          )
        })),

      setMaskData: (id, data) =>
        set((state) => ({
          localMasks: state.localMasks.map((mask) =>
            mask.id === id && (mask.type === 'brush' || mask.type === 'redeye')
              ? { ...mask, geometry: { ...mask.geometry, data } }
              : mask
          )
        })),

      setRedeyeIntensity: (id, value) =>
        set((state) => ({
          localMasks: state.localMasks.map((mask) =>
            mask.id === id && mask.type === 'redeye'
              ? { ...mask, redeyeIntensity: clamp(value, 0, 100) }
              : mask
          )
        })),

      setMaskAdjustment: (id, key, value) =>
        set((state) => ({
          localMasks: state.localMasks.map((mask) =>
            mask.id === id ? { ...mask, adjustments: { ...mask.adjustments, [key]: value } } : mask
          )
        })),

      setMaskBrush: (partial) =>
        set((state) => {
          const next = { ...state.maskBrush, ...partial }
          return {
            maskBrush: { ...next, size: clamp(next.size, 5, MAX_MASK_BRUSH_SIZE) }
          }
        }),

      setCompositionGuide: (enabled) => set({ compositionGuide: enabled }),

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

      applyAutoWhiteBalance: (temperature, tint) =>
        set((state) => ({
          adjustments: {
            ...state.adjustments,
            temperature: clamp(temperature, -100, 100),
            tint: clamp(tint, -100, 100)
          }
        })),

      setFilter: (filterId) => set({ filterId }),

      setCurve: (channel, points) =>
        set((state) => ({
          adjustments: {
            ...state.adjustments,
            curve: { ...state.adjustments.curve, [channel]: points }
          }
        })),

      setHsl: (range, partial) =>
        set((state) => ({
          adjustments: {
            ...state.adjustments,
            hsl: {
              ...state.adjustments.hsl,
              [range]: { ...state.adjustments.hsl[range], ...partial }
            }
          }
        })),

      setColorGrade: (channel, partial) =>
        set((state) => ({
          adjustments: {
            ...state.adjustments,
            colorGrade: {
              ...state.adjustments.colorGrade,
              [channel]: { ...state.adjustments.colorGrade[channel], ...partial }
            }
          }
        })),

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
          localMasks: state.localMasks,
          adjustments: state.adjustments,
          filterId: state.filterId,
          cutout: {
            ...state.cutout,
            status,
            progress: 0,
            errorCode: null
          },
          background: state.background
        }
      },
      // 去背進度等暫時性欄位不應產生歷史紀錄
      equality: (past, current) =>
        past.crop === current.crop &&
        past.mask === current.mask &&
        past.localMasks === current.localMasks &&
        past.adjustments === current.adjustments &&
        past.filterId === current.filterId &&
        past.background === current.background &&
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
