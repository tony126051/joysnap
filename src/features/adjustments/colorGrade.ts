import { clampByte } from '@/lib/math'

export interface ColorGradeChannel {
  color: string
  amount: number
}

export interface ColorGradeState {
  shadows: ColorGradeChannel
  midtones: ColorGradeChannel
  highlights: ColorGradeChannel
}

export type ColorGradeKey = keyof ColorGradeState

export const DEFAULT_COLOR_GRADE: ColorGradeState = {
  shadows: { color: '#4f7cff', amount: 0 },
  midtones: { color: '#ff7a59', amount: 0 },
  highlights: { color: '#ffd166', amount: 0 }
}

function hexToRgb(hex: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) {
    return null
  }
  const value = Number.parseInt(match[1]!, 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

/** 顏色分級：依亮度權重分別為陰影／中間調／亮部上色 */
export function applyColorGrade(imageData: ImageData, state: ColorGradeState): ImageData {
  const shadowAmount = state.shadows.amount / 100
  const midAmount = state.midtones.amount / 100
  const highlightAmount = state.highlights.amount / 100
  if (shadowAmount === 0 && midAmount === 0 && highlightAmount === 0) {
    return imageData
  }

  const shadows = hexToRgb(state.shadows.color)
  const midtones = hexToRgb(state.midtones.color)
  const highlights = hexToRgb(state.highlights.color)
  if (!shadows || !midtones || !highlights) {
    return imageData
  }

  const { data } = imageData
  const strength = 0.6

  for (let offset = 0; offset < data.length; offset += 4) {
    const red = data[offset]!
    const green = data[offset + 1]!
    const blue = data[offset + 2]!
    const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255
    const shadowWeight = (1 - luminance) ** 2
    const highlightWeight = luminance ** 2
    const midWeight = Math.max(0, 1 - shadowWeight - highlightWeight)

    for (let channel = 0; channel < 3; channel += 1) {
      let value = data[offset + channel]!
      value += (shadows[channel]! - value) * shadowAmount * shadowWeight * strength
      value += (midtones[channel]! - value) * midAmount * midWeight * strength
      value += (highlights[channel]! - value) * highlightAmount * highlightWeight * strength
      data[offset + channel] = clampByte(value)
    }
  }

  return imageData
}
