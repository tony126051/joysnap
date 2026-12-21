import { boxBlur } from '@/lib/boxBlur'
import { clampByte } from '@/lib/math'
import { estimateNoise, type NoiseProfile } from './noiseProfile'

/** 以 guide 為邊緣依據的 guided filter（單通道） */
function guidedFilterPlane(
  guide: Float32Array,
  input: Float32Array,
  width: number,
  height: number,
  radius: number,
  epsilon: number
): Float32Array {
  const size = width * height
  const meanGuide = boxBlur(guide, width, height, radius)
  const meanInput = boxBlur(input, width, height, radius)

  const guideInput = new Float32Array(size)
  const guideSquared = new Float32Array(size)
  for (let index = 0; index < size; index += 1) {
    guideInput[index] = guide[index]! * input[index]!
    guideSquared[index] = guide[index]! ** 2
  }
  const meanGuideInput = boxBlur(guideInput, width, height, radius)
  const meanGuideSquared = boxBlur(guideSquared, width, height, radius)

  const a = new Float32Array(size)
  const b = new Float32Array(size)
  for (let index = 0; index < size; index += 1) {
    const mean = meanGuide[index]!
    const variance = Math.max(0, meanGuideSquared[index]! - mean * mean)
    const coefficient = (meanGuideInput[index]! - mean * meanInput[index]!) / (variance + epsilon)
    a[index] = coefficient
    b[index] = meanInput[index]! - coefficient * mean
  }

  const meanA = boxBlur(a, width, height, radius)
  const meanB = boxBlur(b, width, height, radius)
  const output = new Float32Array(size)
  for (let index = 0; index < size; index += 1) {
    output[index] = meanA[index]! * guide[index]! + meanB[index]!
  }
  return output
}

/** 色彩優先：在 YCbCr 空間對 Cb／Cr 做以亮度為引導的保邊緣降噪 */
function reduceColorNoise(imageData: ImageData, amount: number, profile: NoiseProfile): void {
  const { width, height, data } = imageData
  const size = width * height
  const luma = new Float32Array(size)
  const cb = new Float32Array(size)
  const cr = new Float32Array(size)

  for (let index = 0; index < size; index += 1) {
    const offset = index * 4
    const red = data[offset]!
    const green = data[offset + 1]!
    const blue = data[offset + 2]!
    luma[index] = 0.299 * red + 0.587 * green + 0.114 * blue
    cb[index] = -0.168736 * red - 0.331264 * green + 0.5 * blue
    cr[index] = 0.5 * red - 0.418688 * green - 0.081312 * blue
  }

  const radius = Math.min(16, Math.max(2, Math.round(Math.min(width, height) * 0.012)))
  const epsilon = Math.max(4, profile.chroma ** 2)
  const denoisedCb = guidedFilterPlane(luma, cb, width, height, radius, epsilon)
  const denoisedCr = guidedFilterPlane(luma, cr, width, height, radius, epsilon)

  for (let index = 0; index < size; index += 1) {
    const offset = index * 4
    const mixedCb = cb[index]! + (denoisedCb[index]! - cb[index]!) * amount
    const mixedCr = cr[index]! + (denoisedCr[index]! - cr[index]!) * amount
    data[offset] = clampByte(luma[index]! + 1.402 * mixedCr)
    data[offset + 1] = clampByte(luma[index]! - 0.344136 * mixedCb - 0.714136 * mixedCr)
    data[offset + 2] = clampByte(luma[index]! + 1.772 * mixedCb)
  }
}

/** 亮度降噪：以小模糊後的亮度為引導，避免把雜訊本身當成邊緣 */
function reduceLumaNoise(imageData: ImageData, amount: number, profile: NoiseProfile): void {
  const { width, height, data } = imageData
  const size = width * height
  const luma = new Float32Array(size)
  for (let index = 0; index < size; index += 1) {
    const offset = index * 4
    luma[index] = 0.299 * data[offset]! + 0.587 * data[offset + 1]! + 0.114 * data[offset + 2]!
  }

  const guide = boxBlur(luma, width, height, 1)
  const radius = Math.min(8, Math.max(1, Math.round(Math.min(width, height) * 0.006)))
  const epsilon = Math.max(9, (profile.luma * 1.5) ** 2)
  const denoised = guidedFilterPlane(guide, luma, width, height, radius, epsilon)

  for (let index = 0; index < size; index += 1) {
    const delta = (denoised[index]! - luma[index]!) * amount
    const offset = index * 4
    data[offset] = clampByte(data[offset]! + delta)
    data[offset + 1] = clampByte(data[offset + 1]! + delta)
    data[offset + 2] = clampByte(data[offset + 2]! + delta)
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

  const profile = estimateNoise(imageData)
  if (colorAmount > 0) {
    reduceColorNoise(imageData, colorAmount, profile)
  }
  if (lumaAmount > 0) {
    reduceLumaNoise(imageData, lumaAmount, profile)
  }
  return imageData
}
