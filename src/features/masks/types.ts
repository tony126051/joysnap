import { ASPECT_VALUES, type AspectRatio } from '@/features/editor/transform'

export type LocalMaskType = 'linear' | 'radial' | 'subject' | 'brush' | 'redeye'

export interface LinearMaskGeometry {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface RadialMaskGeometry {
  cx: number
  cy: number
  rx: number
  ry: number
  rotation: number
  feather: number
}

export interface BrushMaskGeometry {
  width: number
  height: number
  /** 每像素遮罩強度 0–255（row-major，索引 y * width + x） */
  data: Uint8Array
}

export interface LocalMaskAdjustments {
  exposure: number
  contrast: number
  saturation: number
  temperature: number
}

export type LocalMaskAdjustmentKey = keyof LocalMaskAdjustments

interface LocalMaskBase {
  id: string
  inverted: boolean
  adjustments: LocalMaskAdjustments
}

export type LocalMask =
  | (LocalMaskBase & { type: 'linear'; geometry: LinearMaskGeometry })
  | (LocalMaskBase & { type: 'radial'; geometry: RadialMaskGeometry })
  | (LocalMaskBase & { type: 'subject'; geometry: Record<string, never> })
  | (LocalMaskBase & { type: 'brush'; geometry: BrushMaskGeometry })
  | (LocalMaskBase & { type: 'redeye'; geometry: BrushMaskGeometry; redeyeIntensity: number })

export const DEFAULT_LOCAL_ADJUSTMENTS: LocalMaskAdjustments = {
  exposure: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0
}

export const DEFAULT_LINEAR_GEOMETRY: LinearMaskGeometry = {
  x1: 0.5,
  y1: 0.1,
  x2: 0.5,
  y2: 0.9
}

export const DEFAULT_RADIAL_GEOMETRY: RadialMaskGeometry = {
  cx: 0.5,
  cy: 0.5,
  rx: 0.3,
  ry: 0.3,
  rotation: 0,
  feather: 0.5
}

/** 筆刷遮罩的點陣解析度上限（最長邊） */
export const BRUSH_MASK_MAX_SIZE = 512

export const MAX_MASK_BRUSH_SIZE = 160

/** 紅眼去除的預設強度（0–100） */
export const DEFAULT_REDEYE_INTENSITY = 100

export interface MaskBrushState {
  size: number
  hardness: number
  mode: 'add' | 'erase'
}

export const DEFAULT_MASK_BRUSH: MaskBrushState = {
  size: 48,
  hardness: 0.6,
  mode: 'add'
}

/** 依裁切比例建立筆刷點陣，讓畫布上的筆刷保持圓形 */
export function createBrushGeometry(aspect: AspectRatio = '1:1'): BrushMaskGeometry {
  const ratio = ASPECT_VALUES[aspect]
  const width =
    ratio >= 1 ? BRUSH_MASK_MAX_SIZE : Math.max(1, Math.round(BRUSH_MASK_MAX_SIZE * ratio))
  const height =
    ratio >= 1 ? Math.max(1, Math.round(BRUSH_MASK_MAX_SIZE / ratio)) : BRUSH_MASK_MAX_SIZE
  return { width, height, data: new Uint8Array(width * height) }
}

export function createMask(
  type: LocalMaskType,
  id: string,
  aspect: AspectRatio = '1:1'
): LocalMask {
  if (type === 'linear') {
    return {
      id,
      type,
      inverted: false,
      geometry: { ...DEFAULT_LINEAR_GEOMETRY },
      adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS }
    }
  }
  if (type === 'radial') {
    return {
      id,
      type,
      inverted: false,
      geometry: { ...DEFAULT_RADIAL_GEOMETRY },
      adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS }
    }
  }
  if (type === 'brush') {
    return {
      id,
      type,
      inverted: false,
      geometry: createBrushGeometry(aspect),
      adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS }
    }
  }
  if (type === 'redeye') {
    return {
      id,
      type,
      inverted: false,
      geometry: createBrushGeometry(aspect),
      redeyeIntensity: DEFAULT_REDEYE_INTENSITY,
      adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS }
    }
  }
  return {
    id,
    type: 'subject',
    inverted: false,
    geometry: {},
    adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS }
  }
}
