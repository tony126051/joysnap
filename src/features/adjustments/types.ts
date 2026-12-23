import { clamp } from '@/lib/math'
import { DEFAULT_COLOR_GRADE, type ColorGradeState } from './colorGrade'
import { DEFAULT_CURVE, type CurveState } from './curve'
import { DEFAULT_HSL, type HslState } from './hsl'

export interface Adjustments {
  brightness: number
  contrast: number
  saturation: number
  temperature: number
  tint: number
  skinTone: number
  sharpen: number
  smooth: number
  comic: number
  lineArt: number
  halftone: number
  vintage: number
  pixelate: number
  glitch: number
  emboss: number
  neon: number
  oilPaint: number
  watercolor: number
  exposure: number
  highlights: number
  shadows: number
  whites: number
  blacks: number
  vibrance: number
  clarity: number
  dehaze: number
  texture: number
  noiseLuma: number
  noiseColor: number
  sharpenMask: number
  wavelet: number
  curve: CurveState
  hsl: HslState
  colorGrade: ColorGradeState
}

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  skinTone: 0,
  sharpen: 0,
  smooth: 0,
  comic: 0,
  lineArt: 0,
  halftone: 0,
  vintage: 0,
  pixelate: 0,
  glitch: 0,
  emboss: 0,
  neon: 0,
  oilPaint: 0,
  watercolor: 0,
  exposure: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  vibrance: 0,
  clarity: 0,
  dehaze: 0,
  texture: 0,
  noiseLuma: 0,
  noiseColor: 0,
  sharpenMask: 0,
  wavelet: 0,
  curve: DEFAULT_CURVE,
  hsl: DEFAULT_HSL,
  colorGrade: DEFAULT_COLOR_GRADE
}

export type NumericAdjustmentKey = {
  [K in keyof Adjustments]: Adjustments[K] extends number ? K : never
}[keyof Adjustments]

export type FilterId =
  | 'original'
  | 'bright'
  | 'soft'
  | 'warm'
  | 'cool'
  | 'mono'
  | 'comic'
  | 'sketch'
  | 'halftone'
  | 'vintage'
  | 'pixelate'
  | 'glitch'
  | 'emboss'
  | 'neon'
  | 'oil'
  | 'watercolor'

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
  { id: 'sketch', adjustments: { lineArt: 100 } },
  { id: 'halftone', adjustments: { halftone: 100 } },
  { id: 'vintage', adjustments: { vintage: 100 } },
  { id: 'pixelate', adjustments: { pixelate: 70 } },
  { id: 'glitch', adjustments: { glitch: 70 } },
  { id: 'emboss', adjustments: { emboss: 100 } },
  { id: 'neon', adjustments: { neon: 100 } },
  { id: 'oil', adjustments: { oilPaint: 100 } },
  { id: 'watercolor', adjustments: { watercolor: 100 } }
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
    tint: clamp(base.tint + manual.tint, -100, 100),
    skinTone: clamp(base.skinTone + manual.skinTone, 0, 100),
    sharpen: clamp(base.sharpen + manual.sharpen, 0, 100),
    smooth: clamp(base.smooth + manual.smooth, 0, 100),
    comic: clamp(base.comic + manual.comic, 0, 100),
    lineArt: clamp(base.lineArt + manual.lineArt, 0, 100),
    halftone: clamp(base.halftone + manual.halftone, 0, 100),
    vintage: clamp(base.vintage + manual.vintage, 0, 100),
    pixelate: clamp(base.pixelate + manual.pixelate, 0, 100),
    glitch: clamp(base.glitch + manual.glitch, 0, 100),
    emboss: clamp(base.emboss + manual.emboss, 0, 100),
    neon: clamp(base.neon + manual.neon, 0, 100),
    oilPaint: clamp(base.oilPaint + manual.oilPaint, 0, 100),
    watercolor: clamp(base.watercolor + manual.watercolor, 0, 100),
    exposure: clamp(base.exposure + manual.exposure, -100, 100),
    highlights: clamp(base.highlights + manual.highlights, -100, 100),
    shadows: clamp(base.shadows + manual.shadows, -100, 100),
    whites: clamp(base.whites + manual.whites, -100, 100),
    blacks: clamp(base.blacks + manual.blacks, -100, 100),
    vibrance: clamp(base.vibrance + manual.vibrance, -100, 100),
    clarity: clamp(base.clarity + manual.clarity, 0, 100),
    dehaze: clamp(base.dehaze + manual.dehaze, -100, 100),
    texture: clamp(base.texture + manual.texture, 0, 100),
    noiseLuma: clamp(base.noiseLuma + manual.noiseLuma, 0, 100),
    noiseColor: clamp(base.noiseColor + manual.noiseColor, 0, 100),
    sharpenMask: clamp(base.sharpenMask + manual.sharpenMask, 0, 100),
    wavelet: clamp(base.wavelet + manual.wavelet, 0, 100),
    curve: manual.curve,
    hsl: manual.hsl,
    colorGrade: manual.colorGrade
  }
}

export function isDefaultAdjustments(adjustments: Adjustments): boolean {
  return (Object.keys(DEFAULT_ADJUSTMENTS) as (keyof Adjustments)[]).every(
    (key) => adjustments[key] === DEFAULT_ADJUSTMENTS[key]
  )
}
