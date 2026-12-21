import { clampByte } from '@/lib/math'

/** 以積分圖做 O(1) 盒狀模糊（邊界取樣窗口會縮小） */
function boxBlur(input: Float32Array, width: number, height: number, radius: number): Float32Array {
  const stride = width + 1
  const integral = new Float64Array(stride * (height + 1))

  for (let y = 0; y < height; y += 1) {
    let rowSum = 0
    for (let x = 0; x < width; x += 1) {
      rowSum += input[y * width + x]!
      integral[(y + 1) * stride + (x + 1)] = integral[y * stride + (x + 1)]! + rowSum
    }
  }

  const output = new Float32Array(input.length)
  for (let y = 0; y < height; y += 1) {
    const y0 = Math.max(0, y - radius)
    const y1 = Math.min(height - 1, y + radius)
    for (let x = 0; x < width; x += 1) {
      const x0 = Math.max(0, x - radius)
      const x1 = Math.min(width - 1, x + radius)
      const sum =
        integral[(y1 + 1) * stride + (x1 + 1)]! -
        integral[y0 * stride + (x1 + 1)]! -
        integral[(y1 + 1) * stride + x0]! +
        integral[y0 * stride + x0]!
      const count = (x1 - x0 + 1) * (y1 - y0 + 1)
      output[y * width + x] = sum / count
    }
  }
  return output
}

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
