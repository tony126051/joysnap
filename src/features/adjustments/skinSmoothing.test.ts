import { describe, expect, it } from 'vitest'
import { guidedFilter } from './skinSmoothing'

function createImageData(
  width: number,
  height: number,
  fill: (x: number, y: number) => [number, number, number],
  alpha = 255
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const [red, green, blue] = fill(x, y)
      data[offset] = red
      data[offset + 1] = green
      data[offset + 2] = blue
      data[offset + 3] = alpha
    }
  }
  return { data, width, height } as ImageData
}

function channelVariance(imageData: ImageData, channel: number): number {
  let sum = 0
  let sumSquared = 0
  const count = imageData.width * imageData.height
  for (let index = 0; index < count; index += 1) {
    const value = imageData.data[index * 4 + channel] ?? 0
    sum += value
    sumSquared += value * value
  }
  const mean = sum / count
  return sumSquared / count - mean * mean
}

describe('guidedFilter', () => {
  it('smooths noise in a flat region', () => {
    const image = createImageData(32, 32, (x, y) => {
      const value = (x + y) % 2 === 0 ? 90 : 150
      return [value, value, value]
    })
    const before = channelVariance(image, 0)

    guidedFilter(image, 4, 60)

    expect(channelVariance(image, 0)).toBeLessThan(before * 0.5)
  })

  it('keeps a strong edge', () => {
    const image = createImageData(32, 32, (x) => (x < 16 ? [40, 40, 40] : [210, 210, 210]))

    guidedFilter(image, 4, 60)

    const left = image.data[(16 * 32 + 4) * 4] ?? 0
    const right = image.data[(16 * 32 + 20) * 4] ?? 0
    expect(left).toBeLessThan(100)
    expect(right).toBeGreaterThan(150)
    expect(right - left).toBeGreaterThan(80)
  })

  it('preserves alpha', () => {
    const image = createImageData(8, 8, () => [100, 100, 100], 123)

    guidedFilter(image, 2, 20)

    expect(image.data[3]).toBe(123)
    expect(image.data[7]).toBe(123)
  })

  it('returns tiny images unchanged in size', () => {
    const image = createImageData(1, 1, () => [10, 20, 30])
    guidedFilter(image, 3, 10)
    expect(image.width).toBe(1)
    expect(image.height).toBe(1)
  })
})
