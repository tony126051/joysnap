export interface Adjustments {
  brightness: number
  contrast: number
  saturation: number
  temperature: number
  sharpen: number
  smooth: number
}

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  sharpen: 0,
  smooth: 0
}

export interface FilterPreset {
  id: string
  adjustments: Partial<Adjustments>
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'original', adjustments: {} },
  { id: 'bright', adjustments: { brightness: 15, contrast: 8 } },
  { id: 'soft', adjustments: { brightness: 8, contrast: -12, saturation: -5, smooth: 20 } },
  { id: 'warm', adjustments: { temperature: 25, saturation: 8 } },
  { id: 'cool', adjustments: { temperature: -25, saturation: 4 } },
  { id: 'mono', adjustments: { saturation: -100, contrast: 12 } }
]

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

export function adjustmentsForFilter(filterId: string | null): Adjustments {
  const preset = FILTER_PRESETS.find((item) => item.id === filterId)
  return { ...DEFAULT_ADJUSTMENTS, ...preset?.adjustments }
}

/** 濾鏡為基底，手動滑桿為疊加 */
export function resolveAdjustments(
  filterId: string | null,
  manual: Adjustments
): Adjustments {
  const base = adjustmentsForFilter(filterId)
  return {
    brightness: clamp(base.brightness + manual.brightness, -100, 100),
    contrast: clamp(base.contrast + manual.contrast, -100, 100),
    saturation: clamp(base.saturation + manual.saturation, -100, 100),
    temperature: clamp(base.temperature + manual.temperature, -100, 100),
    sharpen: clamp(base.sharpen + manual.sharpen, 0, 100),
    smooth: clamp(base.smooth + manual.smooth, 0, 100)
  }
}

export function isDefaultAdjustments(adjustments: Adjustments): boolean {
  return (Object.keys(DEFAULT_ADJUSTMENTS) as (keyof Adjustments)[]).every(
    (key) => adjustments[key] === DEFAULT_ADJUSTMENTS[key]
  )
}
