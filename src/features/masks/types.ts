export type LocalMaskType = 'linear' | 'radial' | 'subject'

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

export function createMask(type: LocalMaskType, id: string): LocalMask {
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
  return {
    id,
    type: 'subject',
    inverted: false,
    geometry: {},
    adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS }
  }
}
