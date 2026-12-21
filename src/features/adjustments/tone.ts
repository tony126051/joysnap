import { clampByte } from '@/lib/math'
import type { Adjustments } from './types'

const TONE_KEYS = ['exposure', 'highlights', 'shadows', 'whites', 'blacks'] as const

/** 以 LUT 實作曝光、亮部、陰影、白色、黑色，避免每像素重複計算 */
export function buildToneLut(adjustments: Adjustments): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256)
  const exposureFactor = 2 ** (adjustments.exposure / 50)
  const shadows = adjustments.shadows / 100
  const highlights = adjustments.highlights / 100
  const whites = adjustments.whites / 100
  const blacks = adjustments.blacks / 100

  for (let index = 0; index < 256; index += 1) {
    let value = (index / 255) * exposureFactor
    const weighted = Math.min(1, Math.max(0, value))
    value += shadows * 0.35 * (1 - weighted) ** 2
    value += highlights * 0.35 * weighted ** 2
    value += whites * 0.25 * weighted
    value += blacks * 0.25 * (1 - weighted)
    lut[index] = clampByte(value * 255)
  }

  return lut
}

export function hasToneChanges(adjustments: Adjustments): boolean {
  return TONE_KEYS.some((key) => adjustments[key] !== 0)
}

export function applyTone(imageData: ImageData, adjustments: Adjustments): ImageData {
  if (!hasToneChanges(adjustments)) {
    return imageData
  }

  const lut = buildToneLut(adjustments)
  const { data } = imageData
  for (let offset = 0; offset < data.length; offset += 4) {
    data[offset] = lut[data[offset]!]!
    data[offset + 1] = lut[data[offset + 1]!]!
    data[offset + 2] = lut[data[offset + 2]!]!
  }
  return imageData
}
