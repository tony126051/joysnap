import { clampByte } from '@/lib/math'

function reduceColorNoise(imageData: ImageData, amount: number): void {
  const { width, height, data } = imageData
  const source = new Uint8ClampedArray(data)
  const at = (x: number, y: number, channel: number): number =>
    source[(y * width + x) * 4 + channel]!

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const offset = (y * width + x) * 4
      const red = at(x, y, 0)
      const green = at(x, y, 1)
      const blue = at(x, y, 2)
      const luminance = 0.299 * red + 0.587 * green + 0.114 * blue
      const originalCb = -0.168736 * red - 0.331264 * green + 0.5 * blue
      const originalCr = 0.5 * red - 0.418688 * green - 0.081312 * blue

      let cb = 0
      let cr = 0
      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          const r = at(x + offsetX, y + offsetY, 0)
          const g = at(x + offsetX, y + offsetY, 1)
          const b = at(x + offsetX, y + offsetY, 2)
          cb += -0.168736 * r - 0.331264 * g + 0.5 * b
          cr += 0.5 * r - 0.418688 * g - 0.081312 * b
        }
      }
      cb /= 9
      cr /= 9

      const mixedCb = originalCb + (cb - originalCb) * amount
      const mixedCr = originalCr + (cr - originalCr) * amount
      data[offset] = clampByte(luminance + 1.402 * mixedCr)
      data[offset + 1] = clampByte(luminance - 0.344136 * mixedCb - 0.714136 * mixedCr)
      data[offset + 2] = clampByte(luminance + 1.772 * mixedCb)
    }
  }
}

function reduceLumaNoise(imageData: ImageData, amount: number): void {
  const { width, height, data } = imageData
  const source = new Uint8ClampedArray(data)
  const at = (x: number, y: number, channel: number): number =>
    source[(y * width + x) * 4 + channel]!

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const offset = (y * width + x) * 4
      for (let channel = 0; channel < 3; channel += 1) {
        const value = at(x, y, channel)
        let weightedSum = 0
        let weightTotal = 0
        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
          for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
            const neighbor = at(x + offsetX, y + offsetY, channel)
            const difference = Math.abs(neighbor - value)
            const weight = 1 / (1 + (difference / 24) ** 2)
            weightedSum += neighbor * weight
            weightTotal += weight
          }
        }
        const smoothed = weightTotal > 0 ? weightedSum / weightTotal : value
        data[offset + channel] = clampByte(value + (smoothed - value) * amount)
      }
    }
  }
}

/** 降噪：先處理色彩雜訊（Cb/Cr），再做邊緣保留的亮度平滑 */
export function applyNoiseReduction(
  imageData: ImageData,
  luminance: number,
  color: number
): ImageData {
  const lumaAmount = Math.min(100, Math.max(0, luminance)) / 100
  const colorAmount = Math.min(100, Math.max(0, color)) / 100
  if (lumaAmount === 0 && colorAmount === 0) {
    return imageData
  }
  if (colorAmount > 0) {
    reduceColorNoise(imageData, colorAmount)
  }
  if (lumaAmount > 0) {
    reduceLumaNoise(imageData, lumaAmount)
  }
  return imageData
}
