import { clampByte } from '@/lib/math'

const KERNEL = [-2, -1, 0, -1, 1, 1, 0, 1, 2]

/** 浮雕：3×3 卷積 + 128 偏移 */
export function emboss(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const output = new Uint8ClampedArray(data)

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      let sum = 0
      for (let kernelY = -1; kernelY <= 1; kernelY += 1) {
        for (let kernelX = -1; kernelX <= 1; kernelX += 1) {
          const offset = ((y + kernelY) * width + (x + kernelX)) * 4
          const luminance =
            0.299 * data[offset]! + 0.587 * data[offset + 1]! + 0.114 * data[offset + 2]!
          sum += luminance * KERNEL[(kernelY + 1) * 3 + (kernelX + 1)]!
        }
      }

      const value = clampByte(sum + 128)
      const offset = (y * width + x) * 4
      for (let channel = 0; channel < 3; channel += 1) {
        const original = data[offset + channel]!
        output[offset + channel] = clampByte(original + (value - original) * amount)
      }
    }
  }

  imageData.data.set(output)
  return imageData
}
