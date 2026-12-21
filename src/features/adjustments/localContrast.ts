import { clampByte } from '@/lib/math'

/**
 * 局部對比（清晰度／紋理）：以模糊版本作為低頻基準，把高頻差異加回去。
 * amount 為 -1..1。
 */
export function applyLocalContrast(
  imageData: ImageData,
  blurred: ImageData,
  amount: number
): ImageData {
  if (amount === 0) {
    return imageData
  }

  const { data } = imageData
  const blurredData = blurred.data
  const factor = amount * 2

  for (let offset = 0; offset < data.length; offset += 4) {
    for (let channel = 0; channel < 3; channel += 1) {
      const value = data[offset + channel]!
      const base = blurredData[offset + channel]!
      data[offset + channel] = clampByte(value + (value - base) * factor)
    }
  }

  return imageData
}
