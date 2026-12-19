export interface MaskSnapshot {
  dataUrl: string
  width: number
  height: number
}

export type CutoutStatus = 'idle' | 'loading' | 'ready' | 'error'

export type CutoutErrorCode = 'worker' | 'unknown'

export interface CutoutState {
  enabled: boolean
  status: CutoutStatus
  progress: number
  errorCode: CutoutErrorCode | null
  feather: number
  edgeShift: number
}

export type BrushMode = 'off' | 'restore' | 'erase'

export interface BrushState {
  mode: BrushMode
  size: number
  hardness: number
}

export const DEFAULT_CUTOUT: CutoutState = {
  enabled: false,
  status: 'idle',
  progress: 0,
  errorCode: null,
  feather: 0,
  edgeShift: 0
}

export const DEFAULT_BRUSH: BrushState = {
  mode: 'off',
  size: 40,
  hardness: 0.5
}

export const MAX_MASK_SIZE = 1024
