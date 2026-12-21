import { clampByte } from '@/lib/math'

interface Region {
  red: number
  green: number
  blue: number
  variance: number
}

/**
 * 油畫：Kuwahara 濾波器。
 * 對每個像素取四個重疊區塊，選亮度變異數最小的區塊，以其平均色輸出。
 */
export function oilPaint(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const output = new Uint8ClampedArray(data)
  const radius = width * height > 8_000_000 ? 1 : amount > 0.5 ? 2 : 1
  const offsets: Array<[number, number]> = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1]
  ]

  for (let y = radius; y < height - radius; y += 1) {
    for (let x = radius; x < width - radius; x += 1) {
      let best: Region | null = null

      for (const [quadrantX, quadrantY] of offsets) {
        const startX = x - radius + quadrantX * radius
        const startY = y - radius + quadrantY * radius
        let red = 0
        let green = 0
        let blue = 0
        let luminance = 0
        let luminanceSquared = 0
        let count = 0

        for (let offsetY = 0; offsetY <= radius; offsetY += 1) {
          for (let offsetX = 0; offsetX <= radius; offsetX += 1) {
            const offset = ((startY + offsetY) * width + (startX + offsetX)) * 4
            const r = data[offset]!
            const g = data[offset + 1]!
            const b = data[offset + 2]!
            const l = 0.299 * r + 0.587 * g + 0.114 * b
            red += r
            green += g
            blue += b
            luminance += l
            luminanceSquared += l * l
            count += 1
          }
        }

        const mean = luminance / count
        const variance = luminanceSquared / count - mean * mean
        if (!best || variance < best.variance) {
          best = { red: red / count, green: green / count, blue: blue / count, variance }
        }
      }

      const offset = (y * width + x) * 4
      if (best) {
        output[offset] = clampByte(data[offset]! + (best.red - data[offset]!) * amount)
        output[offset + 1] = clampByte(
          data[offset + 1]! + (best.green - data[offset + 1]!) * amount
        )
        output[offset + 2] = clampByte(data[offset + 2]! + (best.blue - data[offset + 2]!) * amount)
      }
    }
  }

  imageData.data.set(output)
  return imageData
}
