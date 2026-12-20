import { clampByte } from '@/lib/math'

/** 像素化：區塊平均後放大，區塊大小隨影像尺寸與強度縮放 */
export function pixelate(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const block = Math.max(2, Math.round((Math.max(width, height) / 120) * amount))
  const output = new Uint8ClampedArray(data)

  for (let blockY = 0; blockY < height; blockY += block) {
    for (let blockX = 0; blockX < width; blockX += block) {
      const endY = Math.min(blockY + block, height)
      const endX = Math.min(blockX + block, width)
      let red = 0
      let green = 0
      let blue = 0
      let count = 0

      for (let y = blockY; y < endY; y += 1) {
        for (let x = blockX; x < endX; x += 1) {
          const offset = (y * width + x) * 4
          red += data[offset]!
          green += data[offset + 1]!
          blue += data[offset + 2]!
          count += 1
        }
      }

      const averageRed = red / count
      const averageGreen = green / count
      const averageBlue = blue / count

      for (let y = blockY; y < endY; y += 1) {
        for (let x = blockX; x < endX; x += 1) {
          const offset = (y * width + x) * 4
          output[offset] = clampByte(data[offset]! + (averageRed - data[offset]!) * amount)
          output[offset + 1] = clampByte(
            data[offset + 1]! + (averageGreen - data[offset + 1]!) * amount
          )
          output[offset + 2] = clampByte(
            data[offset + 2]! + (averageBlue - data[offset + 2]!) * amount
          )
        }
      }
    }
  }

  imageData.data.set(output)
  return imageData
}
