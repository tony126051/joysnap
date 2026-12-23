import { clampByte } from '@/lib/math'

/** 白平衡估算結果：temperature（-100..100，正＝暖／負＝冷）與 tint（-100..100，正＝洋紅／負＝綠） */
export interface WhiteBalanceEstimate {
  temperature: number
  tint: number
}

/**
 * 以 gray-world/白點估算白平衡。
 * - temperature：偏暖（R>B）回傳負值；偏冷（B>R）回傳正值。
 * - tint：偏綠（G 高）回傳正值；偏洋紅回傳負值。
 * 兩者皆 clamp 到 -100..100。
 */
export function estimateWhiteBalance(imageData: ImageData): WhiteBalanceEstimate {
  const { data } = imageData
  const len = data.length / 4
  let rSum = 0
  let gSum = 0
  let bSum = 0

  for (let i = 0; i < data.length; i += 4) {
    rSum += data[i] ?? 0
    gSum += data[i + 1] ?? 0
    bSum += data[i + 2] ?? 0
  }

  const r = rSum / len
  const g = gSum / len
  const b = bSum / len
  const temperature = clamp(((b - r) / 255) * 100, -100, 100)
  const avgRb = (r + b) / 2
  const tint = clamp(((g - avgRb) / 255) * 100, -100, 100)

  return {
    temperature: Math.round(temperature),
    tint: Math.round(tint)
  }
}

/**
 * 套用 tint（第二白平衡軸）。
 * - tint > 0（洋紅）：降低 G，略提 R+B。
 * - tint < 0（綠）：降低 R+B，略提 G。
 * - tint = 0：直接回傳輸入（no-op，同一個參考）。
 * 以 luminance 為基準，所有輸出 clampByte 到 0..255。
 */
export function applyTint(imageData: ImageData, tint: number): ImageData {
  if (tint === 0) {
    return imageData
  }

  const { data } = imageData
  const strength = Math.abs(tint) / 100

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] ?? 0
    const g = data[i + 1] ?? 0
    const b = data[i + 2] ?? 0
    const luma = 0.299 * r + 0.587 * g + 0.114 * b

    if (tint > 0) {
      data[i] = clampByte(r + luma * strength * 0.15)
      data[i + 1] = clampByte(g - luma * strength * 0.3)
      data[i + 2] = clampByte(b + luma * strength * 0.15)
    } else {
      data[i] = clampByte(r - luma * strength * 0.15)
      data[i + 1] = clampByte(g + luma * strength * 0.3)
      data[i + 2] = clampByte(b - luma * strength * 0.15)
    }
  }

  return imageData
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
