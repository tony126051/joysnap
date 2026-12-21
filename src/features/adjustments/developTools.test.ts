import { describe, expect, it } from 'vitest'
import { applyLocalContrast } from './localContrast'
import { applyDehaze, applyVibrance } from './presence'
import { applyTone, buildToneLut, hasToneChanges } from './tone'
import { DEFAULT_ADJUSTMENTS } from './types'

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

describe('tone', () => {
  it('maps a neutral curve to identity', () => {
    const lut = buildToneLut(DEFAULT_ADJUSTMENTS)
    for (let index = 0; index < 256; index += 17) {
      expect(lut[index]).toBe(index)
    }
  })

  it('brightens with positive exposure', () => {
    const lut = buildToneLut({ ...DEFAULT_ADJUSTMENTS, exposure: 50 })
    expect(lut[64]!).toBeGreaterThan(64)
  })

  it('lifts shadows more than highlights', () => {
    const lut = buildToneLut({ ...DEFAULT_ADJUSTMENTS, shadows: 100 })
    expect(lut[40]! - 40).toBeGreaterThan(lut[220]! - 220)
  })

  it('pulls highlights down', () => {
    const lut = buildToneLut({ ...DEFAULT_ADJUSTMENTS, highlights: -100 })
    expect(lut[220]!).toBeLessThan(220)
  })

  it('applies the LUT to RGB and keeps alpha', () => {
    const imageData = createImageData(2, 1, () => [100, 150, 200])
    imageData.data[3] = 128

    applyTone(imageData, { ...DEFAULT_ADJUSTMENTS, exposure: 50 })

    expect(imageData.data[0]).toBeGreaterThan(100)
    expect(imageData.data[3]).toBe(128)
  })

  it('skips when there are no tone changes', () => {
    const imageData = createImageData(2, 1, () => [10, 20, 30])
    const before = Array.from(imageData.data)

    expect(hasToneChanges(DEFAULT_ADJUSTMENTS)).toBe(false)
    expect(applyTone(imageData, DEFAULT_ADJUSTMENTS)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })
})

describe('presence', () => {
  const saturation = (red: number, green: number, blue: number): number => {
    const max = Math.max(red, green, blue)
    const min = Math.min(red, green, blue)
    return max === 0 ? 0 : (max - min) / max
  }

  it('boosts low-saturation pixels more than saturated ones', () => {
    const imageData = createImageData(2, 1, (x) => (x === 0 ? [130, 120, 110] : [255, 0, 0]))
    const dullBefore = saturation(130, 120, 110)
    const vividBefore = saturation(255, 0, 0)

    applyVibrance(imageData, 100)

    const dullAfter = saturation(imageData.data[0]!, imageData.data[1]!, imageData.data[2]!)
    const vividAfter = saturation(imageData.data[4]!, imageData.data[5]!, imageData.data[6]!)
    expect(dullAfter - dullBefore).toBeGreaterThan(vividAfter - vividBefore)
  })

  it('increases contrast with dehaze', () => {
    const imageData = createImageData(16, 1, (x) => [x * 16, x * 16, x * 16])
    const before = channelVariance(imageData, 0)

    applyDehaze(imageData, 100)

    expect(channelVariance(imageData, 0)).toBeGreaterThan(before)
  })

  it('adds haze for negative dehaze', () => {
    const imageData = createImageData(4, 1, () => [50, 50, 50])

    applyDehaze(imageData, -100)

    expect(imageData.data[0]).toBeGreaterThan(50)
  })
})

describe('localContrast', () => {
  it('adds the high-frequency difference back', () => {
    const imageData = createImageData(2, 1, () => [100, 100, 100])
    const blurred = createImageData(2, 1, () => [80, 80, 80])

    applyLocalContrast(imageData, blurred, 1)

    expect(imageData.data[0]).toBe(140)
  })

  it('returns the input when amount is 0', () => {
    const imageData = createImageData(2, 1, () => [100, 100, 100])
    const blurred = createImageData(2, 1, () => [80, 80, 80])
    expect(applyLocalContrast(imageData, blurred, 0)).toBe(imageData)
  })
})
