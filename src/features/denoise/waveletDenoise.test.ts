import { describe, expect, it } from 'vitest'
import { waveletDenoise } from './waveletDenoise'

function createImageData(
  width: number,
  height: number,
  pixel: (x: number, y: number) => number
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const value = pixel(x, y)
      const offset = (y * width + x) * 4
      data[offset] = value
      data[offset + 1] = value
      data[offset + 2] = value
      data[offset + 3] = 255
    }
  }
  return { data, width, height } as ImageData
}

function variance(imageData: ImageData): number {
  let sum = 0
  let sumSquared = 0
  let count = 0
  for (let index = 0; index < imageData.data.length; index += 4) {
    const value = imageData.data[index] ?? 0
    sum += value
    sumSquared += value * value
    count += 1
  }
  const mean = sum / count
  return sumSquared / count - mean * mean
}

function average(imageData: ImageData, fromX: number, toX: number): number {
  let total = 0
  let count = 0
  for (let y = 0; y < imageData.height; y += 1) {
    for (let x = fromX; x < toX; x += 1) {
      total += imageData.data[(y * imageData.width + x) * 4] ?? 0
      count += 1
    }
  }
  return total / count
}

describe('waveletDenoise', () => {
  it('returns the input at strength 0', () => {
    const imageData = createImageData(8, 8, () => 128)
    const before = Array.from(imageData.data)
    expect(waveletDenoise(imageData, 0)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })

  it('reduces noise variance', () => {
    const imageData = createImageData(32, 32, (x, y) => ((x * 7 + y * 13) % 2 === 0 ? 100 : 150))
    const before = variance(imageData)

    waveletDenoise(imageData, 100)

    expect(variance(imageData)).toBeLessThan(before)
  })

  it('keeps a strong edge', () => {
    const imageData = createImageData(32, 32, (x) => (x < 16 ? 20 : 220))

    waveletDenoise(imageData, 100)

    expect(average(imageData, 0, 12)).toBeLessThan(60)
    expect(average(imageData, 20, 32)).toBeGreaterThan(180)
  })

  it('keeps alpha untouched', () => {
    const imageData = createImageData(16, 16, () => 90)
    waveletDenoise(imageData, 50)
    expect(imageData.data[3]).toBe(255)
  })

  it('keeps an edge while removing noise around it', () => {
    const imageData = createImageData(32, 32, (x, y) => {
      const base = x < 16 ? 40 : 210
      return base + ((x * 7 + y * 13) % 2 === 0 ? -10 : 10)
    })

    waveletDenoise(imageData, 100)

    const left = average(imageData, 0, 10)
    const right = average(imageData, 22, 32)
    expect(left).toBeGreaterThan(20)
    expect(left).toBeLessThan(70)
    expect(right).toBeGreaterThan(180)
  })
})
