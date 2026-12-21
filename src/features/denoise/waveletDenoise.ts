import { clampByte } from '@/lib/math'

const KERNEL = [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16] as const
const LEVELS = 3

function convolve(input: Float32Array, width: number, height: number, step: number): Float32Array {
  const horizontal = new Float32Array(input.length)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0
      for (let k = -2; k <= 2; k += 1) {
        const sampleX = Math.min(width - 1, Math.max(0, x + k * step))
        sum += input[y * width + sampleX]! * KERNEL[k + 2]!
      }
      horizontal[y * width + x] = sum
    }
  }

  const vertical = new Float32Array(input.length)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0
      for (let k = -2; k <= 2; k += 1) {
        const sampleY = Math.min(height - 1, Math.max(0, y + k * step))
        sum += horizontal[sampleY * width + x]! * KERNEL[k + 2]!
      }
      vertical[y * width + x] = sum
    }
  }
  return vertical
}

/**
 * à trous 小波降噪：對亮度細節層做軟閾值再重建。
 * 比固定 3×3 濾波更能保留邊緣，代價是計算量較高。
 */
export function waveletDenoise(imageData: ImageData, strength: number): ImageData {
  const amount = Math.min(100, Math.max(0, strength)) / 100
  if (amount === 0) {
    return imageData
  }

  const { width, height, data } = imageData
  const luma = new Float32Array(width * height)
  for (let index = 0; index < luma.length; index += 1) {
    const offset = index * 4
    luma[index] = 0.299 * data[offset]! + 0.587 * data[offset + 1]! + 0.114 * data[offset + 2]!
  }

  const approximations: Float32Array[] = [luma]
  const details: Float32Array[] = []
  for (let level = 0; level < LEVELS; level += 1) {
    const current = approximations[level]!
    const next = convolve(current, width, height, 2 ** level)
    const detail = new Float32Array(current.length)
    for (let index = 0; index < current.length; index += 1) {
      detail[index] = current[index]! - next[index]!
    }
    approximations.push(next)
    details.push(detail)
  }

  // 以最細層 detail 的中位數估計雜訊（MAD / 0.6745），讓閾值隨實際噪聲調整
  const finest = details[0]!
  const sampleStep = Math.max(1, Math.floor(finest.length / 65536))
  const magnitudes: number[] = []
  for (let index = 0; index < finest.length; index += sampleStep) {
    magnitudes.push(Math.abs(finest[index]!))
  }
  magnitudes.sort((a, b) => a - b)
  const median = magnitudes.length > 0 ? magnitudes[Math.floor(magnitudes.length / 2)]! : 0
  const sigma = Math.min(64, median / 0.6745)

  const reconstructed = new Float32Array(approximations[LEVELS]!)
  const baseThreshold = (2 + sigma * 1.5) * amount
  for (let level = 0; level < LEVELS; level += 1) {
    const threshold = baseThreshold * (1 + level * 0.35)
    const detail = details[level]!
    for (let index = 0; index < reconstructed.length; index += 1) {
      const value = detail[index]!
      const magnitude = Math.abs(value)
      reconstructed[index] =
        reconstructed[index]! + Math.sign(value) * Math.max(0, magnitude - threshold)
    }
  }

  for (let index = 0; index < luma.length; index += 1) {
    const delta = reconstructed[index]! - luma[index]!
    const offset = index * 4
    data[offset] = clampByte(data[offset]! + delta)
    data[offset + 1] = clampByte(data[offset + 1]! + delta)
    data[offset + 2] = clampByte(data[offset + 2]! + delta)
  }

  return imageData
}
