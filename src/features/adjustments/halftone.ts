import { clampByte } from '@/lib/math'

/** 網點：以亮度決定每格黑點大小（漫畫陰影） */
export function halftone(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const cell = Math.max(4, Math.round(Math.max(width, height) / 160))
  const columns = Math.ceil(width / cell)
  const rows = Math.ceil(height / cell)
  const sums = new Float32Array(columns * rows)
  const counts = new Uint32Array(columns * rows)

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const luminance =
        0.299 * data[offset]! + 0.587 * data[offset + 1]! + 0.114 * data[offset + 2]!
      const index = Math.floor(y / cell) * columns + Math.floor(x / cell)
      sums[index] = sums[index]! + luminance
      counts[index] = counts[index]! + 1
    }
  }

  const output = new Uint8ClampedArray(data)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const cellX = Math.floor(x / cell)
      const cellY = Math.floor(y / cell)
      const index = cellY * columns + cellX
      const average = sums[index]! / Math.max(1, counts[index]!)
      const distance = Math.hypot(
        x + 0.5 - (cellX * cell + cell / 2),
        y + 0.5 - (cellY * cell + cell / 2)
      )
      const radius = (1 - average / 255) * cell * 0.62
      const target = distance <= radius ? 0 : 255
      const offset = (y * width + x) * 4
      for (let channel = 0; channel < 3; channel += 1) {
        const value = data[offset + channel]!
        output[offset + channel] = clampByte(value + (target - value) * amount)
      }
    }
  }

  imageData.data.set(output)
  return imageData
}
