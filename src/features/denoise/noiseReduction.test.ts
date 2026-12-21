import { describe, expect, it } from 'vitest'
import { applyNoiseReduction } from './noiseReduction'

function createImageData(
  width: number,
  height: number,
  pixel: (x: number, y: number) => [number, number, number]
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue] = pixel(x, y)
      const offset = (y * width + x) * 4
      data[offset] = red
      data[offset + 1] = green
      data[offset + 2] = blue
      data[offset + 3] = 255
    }
  }
  return { data, width, height } as ImageData
}

function channelVariance(imageData: ImageData, channel: number): number {
  let sum = 0
  let sumSquared = 0
  let count = 0
  for (let index = channel; index < imageData.data.length; index += 4) {
    const value = imageData.data[index] ?? 0
    sum += value
    sumSquared += value * value
    count += 1
  }
  const mean = sum / count
  return sumSquared / count - mean * mean
}

function averageColorDifference(imageData: ImageData): number {
  let total = 0
  let count = 0
  for (let offset = 0; offset < imageData.data.length; offset += 4) {
    total += Math.abs((imageData.data[offset] ?? 0) - (imageData.data[offset + 1] ?? 0))
    count += 1
  }
  return total / count
}

describe('applyNoiseReduction', () => {
  it('returns the input when both amounts are 0', () => {
    const imageData = createImageData(4, 4, () => [10, 20, 30])
    const before = Array.from(imageData.data)
    expect(applyNoiseReduction(imageData, 0, 0)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })

  it('smooths luminance noise', () => {
    const imageData = createImageData(9, 9, () => [120, 120, 120])
    const spike = (4 * 9 + 4) * 4
    imageData.data[spike] = 255
    imageData.data[spike + 1] = 255
    imageData.data[spike + 2] = 255
    const before = channelVariance(imageData, 0)

    applyNoiseReduction(imageData, 100, 0)

    expect(channelVariance(imageData, 0)).toBeLessThan(before)
  })

  it('smooths color noise', () => {
    const imageData = createImageData(9, 9, (x, y) =>
      (x + y) % 2 === 0 ? [180, 60, 60] : [60, 180, 60]
    )
    const before = averageColorDifference(imageData)

    applyNoiseReduction(imageData, 0, 100)

    expect(averageColorDifference(imageData)).toBeLessThan(before)
  })

  it('keeps alpha untouched', () => {
    const imageData = createImageData(9, 9, () => [100, 100, 100])
    applyNoiseReduction(imageData, 50, 50)
    expect(imageData.data[3]).toBe(255)
  })

  it('keeps a strong color edge while smoothing chroma', () => {
    const imageData = createImageData(32, 32, (x) => (x < 16 ? [200, 60, 60] : [60, 200, 60]))

    applyNoiseReduction(imageData, 0, 100)

    const left = imageData.data[(16 * 32 + 4) * 4] ?? 0
    const right = imageData.data[(16 * 32 + 20) * 4] ?? 0
    expect(left).toBeGreaterThan(right + 60)
  })

  it('handles images smaller than the filter window', () => {
    const imageData = createImageData(2, 2, () => [100, 50, 20])
    expect(() => applyNoiseReduction(imageData, 100, 100)).not.toThrow()
  })
})
