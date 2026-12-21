import { describe, expect, it } from 'vitest'
import { hashNoise } from '@/lib/math'
import {
  estimateNoise,
  ISO_DENOISE_PRESETS,
  isoPresetForIso,
  matchingIsoPreset
} from './noiseProfile'

function createImageData(
  width: number,
  height: number,
  pixel: (x: number, y: number) => [number, number, number]
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const [red, green, blue] = pixel(x, y)
      data[offset] = red
      data[offset + 1] = green
      data[offset + 2] = blue
      data[offset + 3] = 255
    }
  }
  return { data, width, height } as ImageData
}

describe('estimateNoise', () => {
  it('reports no noise for a flat image', () => {
    const profile = estimateNoise(createImageData(32, 32, () => [120, 120, 120]))
    expect(profile.luma).toBeCloseTo(0)
    expect(profile.chroma).toBeCloseTo(0)
  })

  it('estimates luminance noise', () => {
    const profile = estimateNoise(
      createImageData(64, 64, (x, y) => {
        const value = 128 + (hashNoise(x, y) - 0.5) * 40
        return [value, value, value]
      })
    )
    // 均勻分布 ±20 的標準差約 11.5
    expect(profile.luma).toBeGreaterThan(4)
    expect(profile.luma).toBeLessThan(24)
  })

  it('estimates chroma noise from colored speckles', () => {
    const profile = estimateNoise(
      createImageData(64, 64, (x, y) => {
        const noise = (hashNoise(x, y) - 0.5) * 60
        return [128 + noise, 128, 128 - noise]
      })
    )
    expect(profile.chroma).toBeGreaterThan(2)
  })

  it('is not fooled by a clean edge', () => {
    const profile = estimateNoise(
      createImageData(64, 64, (x) => (x < 32 ? [30, 30, 30] : [220, 220, 220]))
    )
    expect(profile.luma).toBeLessThan(4)
  })

  it('returns zeros for images smaller than 3×3', () => {
    expect(estimateNoise(createImageData(2, 2, () => [10, 10, 10]))).toEqual({
      luma: 0,
      chroma: 0
    })
  })
})

describe('ISO presets', () => {
  it('looks up a preset by ISO', () => {
    expect(isoPresetForIso(3200)).toMatchObject({ iso: 3200 })
    expect(isoPresetForIso(123)).toBeNull()
  })

  it('matches slider values back to an ISO preset', () => {
    const preset = ISO_DENOISE_PRESETS[2]!
    expect(matchingIsoPreset(preset.luma, preset.color, preset.wavelet)).toBe(preset.iso)
    expect(matchingIsoPreset(1, 2, 3)).toBeNull()
  })
})
