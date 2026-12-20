import { describe, expect, it } from 'vitest'
import { emboss } from './emboss'
import { glitch } from './glitch'
import { halftone } from './halftone'
import { neon } from './neon'
import { oilPaint } from './oilPaint'
import { pixelate } from './pixelate'
import { vintage } from './vintage'
import { watercolor } from './watercolor'

function createImageData(width: number, height: number, fill: [number, number, number]): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < width * height; index += 1) {
    data[index * 4] = fill[0]
    data[index * 4 + 1] = fill[1]
    data[index * 4 + 2] = fill[2]
    data[index * 4 + 3] = 255
  }
  return { data, width, height } as ImageData
}

describe('halftone', () => {
  it('renders a grayscale dot pattern', () => {
    const imageData = createImageData(64, 64, [128, 128, 128])

    halftone(imageData, 100)

    const values = new Set<number>()
    for (let index = 0; index < imageData.data.length; index += 4) {
      values.add(imageData.data[index] ?? 0)
    }
    expect(values.has(0)).toBe(true)
    expect(values.has(255)).toBe(true)
    expect(imageData.data[0]).toBe(imageData.data[1])
  })

  it('returns the input at strength 0', () => {
    const imageData = createImageData(8, 8, [10, 20, 30])
    const before = Array.from(imageData.data)
    expect(halftone(imageData, 0)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })
})

describe('vintage', () => {
  it('warms colors and darkens corners', () => {
    const imageData = createImageData(64, 64, [128, 128, 128])

    vintage(imageData, 100)

    const corner = 0
    const center = (32 * 64 + 32) * 4
    expect(imageData.data[corner] ?? 0).toBeGreaterThan(imageData.data[corner + 2] ?? 0)
    expect(imageData.data[corner] ?? 0).toBeLessThan(imageData.data[center] ?? 0)
  })
})

describe('pixelate', () => {
  it('averages pixels within a block', () => {
    const imageData = createImageData(64, 64, [0, 0, 0])
    for (let y = 0; y < 64; y += 1) {
      for (let x = 0; x < 64; x += 1) {
        if ((x + y) % 2 === 0) {
          const offset = (y * 64 + x) * 4
          imageData.data[offset] = 255
        }
      }
    }

    pixelate(imageData, 100)

    expect(imageData.data[0]).toBe(imageData.data[4])
  })
})

describe('glitch', () => {
  it('shifts color channels while keeping alpha', () => {
    const imageData = createImageData(64, 8, [10, 10, 10])
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 64; x += 1) {
        imageData.data[(y * 64 + x) * 4] = x * 4
      }
    }
    const before = Array.from(imageData.data)

    glitch(imageData, 100)

    expect(Array.from(imageData.data)).not.toEqual(before)
    expect(imageData.data[3]).toBe(255)
  })
})

describe('emboss', () => {
  it('produces a gray relief', () => {
    const imageData = createImageData(5, 5, [100, 100, 100])

    emboss(imageData, 100)

    const center = (2 * 5 + 2) * 4
    expect(imageData.data[center]).toBe(228)
  })
})

describe('neon', () => {
  it('darkens flat areas and lights up edges', () => {
    const flat = createImageData(16, 16, [100, 100, 100])
    neon(flat, 100)
    expect(flat.data[0]).toBeLessThan(100)

    const width = 16
    const height = 16
    const edged = createImageData(width, height, [255, 255, 255])
    for (let y = 0; y < height; y += 1) {
      for (let x = 8; x < width; x += 1) {
        const offset = (y * width + x) * 4
        edged.data[offset] = 0
        edged.data[offset + 1] = 0
        edged.data[offset + 2] = 0
      }
    }

    neon(edged, 100)

    const boundary = (8 * width + 7) * 4
    expect(edged.data[boundary + 1]).toBeGreaterThan(200)
  })
})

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

describe('oilPaint', () => {
  it('smooths a noisy image', () => {
    const imageData = createImageData(32, 32, [0, 0, 0])
    for (let y = 0; y < 32; y += 1) {
      for (let x = 0; x < 32; x += 1) {
        const offset = (y * 32 + x) * 4
        const value = (x + y) % 2 === 0 ? 0 : 255
        imageData.data[offset] = value
        imageData.data[offset + 1] = value
        imageData.data[offset + 2] = value
      }
    }
    const before = channelVariance(imageData, 0)

    oilPaint(imageData, 100)

    expect(channelVariance(imageData, 0)).toBeLessThan(before)
    expect(imageData.data[3]).toBe(255)
  })

  it('returns the input at strength 0', () => {
    const imageData = createImageData(8, 8, [10, 20, 30])
    const before = Array.from(imageData.data)
    expect(oilPaint(imageData, 0)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })
})

describe('watercolor', () => {
  it('removes salt-and-pepper noise with the median filter', () => {
    const imageData = createImageData(16, 16, [128, 128, 128])
    const spike = (8 * 16 + 8) * 4
    imageData.data[spike] = 255
    imageData.data[spike + 1] = 255
    imageData.data[spike + 2] = 255

    watercolor(imageData, 100)

    expect(imageData.data[spike] ?? 0).toBeLessThan(200)
  })

  it('returns the input at strength 0', () => {
    const imageData = createImageData(8, 8, [10, 20, 30])
    const before = Array.from(imageData.data)
    expect(watercolor(imageData, 0)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })
})
