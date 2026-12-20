import { clamp } from '@/lib/math'

export interface Adjustments {
  brightness: number
  contrast: number
  saturation: number
  temperature: number
  sharpen: number
  smooth: number
  comic: number
  lineArt: number
}

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  sharpen: 0,
  smooth: 0,
  comic: 0,
  lineArt: 0
}

export type FilterId =
  'original' | 'bright' | 'soft' | 'warm' | 'cool' | 'mono' | 'comic' | 'sketch'

export interface FilterPreset {
  id: FilterId
  adjustments: Partial<Adjustments>
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'original', adjustments: {} },
  { id: 'bright', adjustments: { brightness: 15, contrast: 8 } },
  { id: 'soft', adjustments: { brightness: 8, contrast: -12, saturation: -5, smooth: 20 } },
  { id: 'warm', adjustments: { temperature: 25, saturation: 8 } },
  { id: 'cool', adjustments: { temperature: -25, saturation: 4 } },
  { id: 'mono', adjustments: { saturation: -100, contrast: 12 } },
  { id: 'comic', adjustments: { comic: 85, contrast: 25, saturation: 35, smooth: 20 } },
  { id: 'sketch', adjustments: { lineArt: 100 } }
]

export function adjustmentsForFilter(filterId: FilterId | null): Adjustments {
  const preset = FILTER_PRESETS.find((item) => item.id === filterId)
  return { ...DEFAULT_ADJUSTMENTS, ...preset?.adjustments }
}

/** 濾鏡為基底，手動滑桿為疊加 */
export function resolveAdjustments(filterId: FilterId | null, manual: Adjustments): Adjustments {
  const base = adjustmentsForFilter(filterId)
  return {
    brightness: clamp(base.brightness + manual.brightness, -100, 100),
    contrast: clamp(base.contrast + manual.contrast, -100, 100),
    saturation: clamp(base.saturation + manual.saturation, -100, 100),
    temperature: clamp(base.temperature + manual.temperature, -100, 100),
    sharpen: clamp(base.sharpen + manual.sharpen, 0, 100),
    smooth: clamp(base.smooth + manual.smooth, 0, 100),
    comic: clamp(base.comic + manual.comic, 0, 100),
    lineArt: clamp(base.lineArt + manual.lineArt, 0, 100)
  }
}

export function isDefaultAdjustments(adjustments: Adjustments): boolean {
  return (Object.keys(DEFAULT_ADJUSTMENTS) as (keyof Adjustments)[]).every(
    (key) => adjustments[key] === DEFAULT_ADJUSTMENTS[key]
  )
}
