import { boxBlur } from '@/lib/boxBlur'
import { clampByte } from '@/lib/math'

/**
 * 以亮度為引導的 guided filter：保留強邊緣、抹平低對比區域（磨皮用）。
 * 引導圖先做一次小幅盒狀模糊，避免把雜訊誤認為邊緣。
 * epsilon 越大越平滑；radius 以像素為單位。
 */
export function guidedFilter(imageData: ImageData, radius: number, epsilon: number): ImageData {
  const { width, height, data } = imageData
  if (width <= 0 || height <= 0) {
    return imageData
  }

  const size = width * height
  const safeRadius = Math.max(1, Math.min(Math.floor(radius), Math.max(width, height)))
  const safeEpsilon = Math.max(1, epsilon)

  const luma = new Float32Array(size)
  for (let index = 0; index < size; index += 1) {
    const offset = index * 4
    luma[index] = 0.299 * data[offset]! + 0.587 * data[offset + 1]! + 0.114 * data[offset + 2]!
  }
  // 引導圖只做小幅模糊：抑制雜訊但保留邊緣位置
  const guide = boxBlur(luma, width, height, Math.max(1, Math.round(safeRadius / 4)))
  const guideSquared = new Float32Array(size)
  for (let index = 0; index < size; index += 1) {
    guideSquared[index] = guide[index]! ** 2
  }
  const meanGuideSquared = boxBlur(guideSquared, width, height, safeRadius)
  const guideVariance = new Float32Array(size)
  for (let index = 0; index < size; index += 1) {
    const mean = guide[index]!
    guideVariance[index] = Math.max(0, meanGuideSquared[index]! - mean * mean)
  }

  for (let channel = 0; channel < 3; channel += 1) {
    const source = new Float32Array(size)
    for (let index = 0; index < size; index += 1) {
      source[index] = data[index * 4 + channel]!
    }

    const meanSource = boxBlur(source, width, height, safeRadius)
    const guideSource = new Float32Array(size)
    for (let index = 0; index < size; index += 1) {
      guideSource[index] = guide[index]! * source[index]!
    }
    const meanGuideSource = boxBlur(guideSource, width, height, safeRadius)

    const a = new Float32Array(size)
    const b = new Float32Array(size)
    for (let index = 0; index < size; index += 1) {
      const covariance = meanGuideSource[index]! - guide[index]! * meanSource[index]!
      const coefficient = covariance / (guideVariance[index]! + safeEpsilon)
      a[index] = coefficient
      b[index] = meanSource[index]! - coefficient * guide[index]!
    }

    const meanA = boxBlur(a, width, height, safeRadius)
    const meanB = boxBlur(b, width, height, safeRadius)

    for (let index = 0; index < size; index += 1) {
      data[index * 4 + channel] = clampByte(meanA[index]! * guide[index]! + meanB[index]!)
    }
  }

  return imageData
}
