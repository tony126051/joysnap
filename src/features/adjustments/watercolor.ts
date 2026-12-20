import { clampByte, hashNoise } from '@/lib/math'

function medianOfNine(values: number[]): number {
  values.sort((a, b) => a - b)
  return values[4] ?? 0
}

/** 水彩：中值濾波 + 邊緣加深 + 紙紋顆粒 */
export function watercolor(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const output = new Uint8ClampedArray(data)
  const gray = new Uint8ClampedArray(width * height)
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4
    gray[index] = Math.round(
      0.299 * data[offset]! + 0.587 * data[offset + 1]! + 0.114 * data[offset + 2]!
    )
  }
  const grayAt = (x: number, y: number): number => gray[y * width + x] ?? 0

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const offset = (y * width + x) * 4
      const medians: number[] = []

      for (let channel = 0; channel < 3; channel += 1) {
        const values: number[] = []
        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
          for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
            values.push(data[((y + offsetY) * width + (x + offsetX)) * 4 + channel]!)
          }
        }
        medians.push(medianOfNine(values))
      }

      const gx =
        -grayAt(x - 1, y - 1) -
        2 * grayAt(x - 1, y) -
        grayAt(x - 1, y + 1) +
        grayAt(x + 1, y - 1) +
        2 * grayAt(x + 1, y) +
        grayAt(x + 1, y + 1)
      const gy =
        -grayAt(x - 1, y - 1) -
        2 * grayAt(x, y - 1) -
        grayAt(x + 1, y - 1) +
        grayAt(x - 1, y + 1) +
        2 * grayAt(x, y + 1) +
        grayAt(x + 1, y + 1)
      const ink = Math.min(1, Math.max(0, (Math.hypot(gx, gy) - 40) / 120))
      const grain = (hashNoise(x, y) - 0.5) * 14

      for (let channel = 0; channel < 3; channel += 1) {
        const original = data[offset + channel]!
        const paper = (medians[channel] ?? original) * (1 - 0.25 * ink) + grain
        output[offset + channel] = clampByte(original + (paper - original) * amount)
      }
    }
  }

  imageData.data.set(output)
  return imageData
}
