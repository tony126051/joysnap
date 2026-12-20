import { clampByte } from '@/lib/math'

const NEON_RED = 30
const NEON_GREEN = 229
const NEON_BLUE = 255

/** 霓虹：邊緣偵測後疊加青色發光，並壓暗底色 */
export function neon(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const gray = new Uint8ClampedArray(width * height)
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4
    gray[index] = Math.round(
      0.299 * data[offset]! + 0.587 * data[offset + 1]! + 0.114 * data[offset + 2]!
    )
  }

  const output = new Uint8ClampedArray(data)
  const grayAt = (x: number, y: number): number => gray[y * width + x]!

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      let glow = 0

      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) {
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
        glow = Math.min(1, Math.hypot(gx, gy) / 160) * amount
      }

      const darken = 1 - 0.65 * amount
      output[offset] = clampByte(data[offset]! * darken + NEON_RED * glow)
      output[offset + 1] = clampByte(data[offset + 1]! * darken + NEON_GREEN * glow)
      output[offset + 2] = clampByte(data[offset + 2]! * darken + NEON_BLUE * glow)
    }
  }

  imageData.data.set(output)
  return imageData
}
