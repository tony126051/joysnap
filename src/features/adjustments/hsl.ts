export type ColorRange =
  'red' | 'orange' | 'yellow' | 'green' | 'aqua' | 'blue' | 'purple' | 'magenta'

export interface HslBand {
  hue: number
  saturation: number
  luminance: number
}

export type HslState = Record<ColorRange, HslBand>

export const COLOR_RANGES: ColorRange[] = [
  'red',
  'orange',
  'yellow',
  'green',
  'aqua',
  'blue',
  'purple',
  'magenta'
]

export const HSL_SWATCHES: Record<ColorRange, string> = {
  red: '#ef4444',
  orange: '#f97316',
  yellow: '#eab308',
  green: '#22c55e',
  aqua: '#06b6d4',
  blue: '#3b82f6',
  purple: '#8b5cf6',
  magenta: '#ec4899'
}

const RANGE_CENTERS: Record<ColorRange, number> = {
  red: 0,
  orange: 30,
  yellow: 60,
  green: 120,
  aqua: 180,
  blue: 240,
  purple: 280,
  magenta: 320
}

const emptyBand = (): HslBand => ({ hue: 0, saturation: 0, luminance: 0 })

export const DEFAULT_HSL: HslState = {
  red: emptyBand(),
  orange: emptyBand(),
  yellow: emptyBand(),
  green: emptyBand(),
  aqua: emptyBand(),
  blue: emptyBand(),
  purple: emptyBand(),
  magenta: emptyBand()
}

function isDefaultBand(band: HslBand): boolean {
  return band.hue === 0 && band.saturation === 0 && band.luminance === 0
}

function rgbToHsl(red: number, green: number, blue: number): [number, number, number] {
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const lightness = (max + min) / 2
  if (max === min) {
    return [0, 0, lightness]
  }
  const delta = max - min
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
  let hue: number
  if (max === r) {
    hue = ((g - b) / delta + (g < b ? 6 : 0)) * 60
  } else if (max === g) {
    hue = ((b - r) / delta + 2) * 60
  } else {
    hue = ((r - g) / delta + 4) * 60
  }
  return [hue, saturation, lightness]
}

function hslToRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const h = (((hue % 360) + 360) % 360) / 360
  if (saturation === 0) {
    const value = Math.round(lightness * 255)
    return [value, value, value]
  }
  const q =
    lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation
  const p = 2 * lightness - q
  const toChannel = (t: number): number => {
    let value = t
    if (value < 0) value += 1
    if (value > 1) value -= 1
    if (value < 1 / 6) return p + (q - p) * 6 * value
    if (value < 1 / 2) return q
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6
    return p
  }
  return [
    Math.round(toChannel(h + 1 / 3) * 255),
    Math.round(toChannel(h) * 255),
    Math.round(toChannel(h - 1 / 3) * 255)
  ]
}

/** HSL 8 色：依色相近鄰加權調整色相／飽和度／亮度 */
export function applyHsl(imageData: ImageData, state: HslState): ImageData {
  if (COLOR_RANGES.every((range) => isDefaultBand(state[range]))) {
    return imageData
  }

  const { data } = imageData
  for (let offset = 0; offset < data.length; offset += 4) {
    const red = data[offset]!
    const green = data[offset + 1]!
    const blue = data[offset + 2]!
    const max = Math.max(red, green, blue)
    const min = Math.min(red, green, blue)
    if (max - min < 4) {
      continue
    }

    const [hue, saturation, lightness] = rgbToHsl(red, green, blue)
    let hueShift = 0
    let saturationShift = 0
    let luminanceShift = 0
    let weightTotal = 0

    for (const range of COLOR_RANGES) {
      const center = RANGE_CENTERS[range]
      const distance = Math.abs(((hue - center + 540) % 360) - 180)
      const weight = Math.max(0, 1 - distance / 60)
      if (weight === 0) {
        continue
      }
      const band = state[range]
      hueShift += band.hue * weight
      saturationShift += band.saturation * weight
      luminanceShift += band.luminance * weight
      weightTotal += weight
    }

    if (weightTotal === 0) {
      continue
    }

    const nextHue = hue + (hueShift / weightTotal) * 0.3
    const nextSaturation = Math.min(
      1,
      Math.max(0, saturation * (1 + saturationShift / weightTotal / 100))
    )
    const nextLightness = Math.min(
      1,
      Math.max(0, lightness + (luminanceShift / weightTotal / 100) * 0.25)
    )
    const [nextRed, nextGreen, nextBlue] = hslToRgb(nextHue, nextSaturation, nextLightness)
    data[offset] = nextRed
    data[offset + 1] = nextGreen
    data[offset + 2] = nextBlue
  }

  return imageData
}
