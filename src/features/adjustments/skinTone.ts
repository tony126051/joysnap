import { clampByte } from '@/lib/math'

/**
 * 膚色校正：僅對偵測為膚色的像素作用，強度 0..100，0 = no-op。
 * 膚色偵測採 YCbCr 經驗規則（Cr 133..177, Cb 77..127）。
 * 對膚色像素：R 隨強度提升、B 隨強度降低，讓膚色更自然；非膚色像素不變。
 * 結果皆 clampByte 到 0..255。
 */
export function applySkinTone(imageData: ImageData, strength: number): ImageData {
  if (strength === 0) {
    return imageData
  }

  const { data } = imageData
  const clamped = Math.max(0, Math.min(100, strength))
  const delta = (clamped / 100) * 40

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] ?? 0
    const g = data[i + 1] ?? 0
    const b = data[i + 2] ?? 0

    const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b
    const cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b

    const isSkin = cr >= 133 && cr <= 177 && cb >= 77 && cb <= 127
    if (isSkin) {
      data[i] = clampByte(r + delta)
      data[i + 2] = clampByte(b - delta)
    }
  }

  return imageData
}
