import { clampByte, hashNoise } from '@/lib/math'

/** 故障藝術：RGB 通道水平位移 + 隨機列切片 */
export function glitch(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const output = new Uint8ClampedArray(data)
  const maxShift = Math.round(width * 0.06 * amount)
  const wrap = (value: number): number => ((value % width) + width) % width

  for (let y = 0; y < height; y += 1) {
    const rowNoise = hashNoise(7, y)
    const redShift = Math.round((rowNoise - 0.5) * 2 * maxShift)
    const blueShift = -redShift
    const slice = rowNoise > 0.8 ? Math.round((hashNoise(13, y) - 0.5) * width * 0.2 * amount) : 0

    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const redOffset = (y * width + wrap(x + redShift + slice)) * 4
      const blueOffset = (y * width + wrap(x + blueShift + slice)) * 4

      const red = data[offset]!
      const blue = data[offset + 2]!
      output[offset] = clampByte(red + (data[redOffset]! - red) * amount)
      output[offset + 2] = clampByte(blue + (data[blueOffset + 2]! - blue) * amount)
    }
  }

  imageData.data.set(output)
  return imageData
}
