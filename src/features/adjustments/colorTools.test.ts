import { describe, expect, it } from 'vitest'
import { applyColorGrade, DEFAULT_COLOR_GRADE } from './colorGrade'
import { applyCurve, buildCurveLut, DEFAULT_CURVE, isIdentityCurve } from './curve'
import { applyHsl, DEFAULT_HSL } from './hsl'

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

describe('curve', () => {
  it('maps identity to a linear LUT', () => {
    const lut = buildCurveLut(DEFAULT_CURVE.rgb)
    expect(lut[0]).toBe(0)
    expect(lut[128]).toBe(128)
    expect(lut[255]).toBe(255)
    expect(isIdentityCurve(DEFAULT_CURVE.rgb)).toBe(true)
  })

  it('interpolates between control points', () => {
    const lut = buildCurveLut([
      { x: 0, y: 0 },
      { x: 128, y: 64 },
      { x: 255, y: 255 }
    ])
    expect(lut[128]).toBe(64)
    expect(lut[64]).toBe(32)
  })

  it('returns the input for identity curves', () => {
    const imageData = createImageData(2, 1, () => [10, 20, 30])
    const before = Array.from(imageData.data)
    expect(applyCurve(imageData, DEFAULT_CURVE)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })

  it('applies the master and per-channel curves', () => {
    const imageData = createImageData(1, 1, () => [100, 100, 100])

    applyCurve(imageData, {
      ...DEFAULT_CURVE,
      red: [
        { x: 0, y: 0 },
        { x: 255, y: 0 }
      ]
    })

    expect(imageData.data[0]).toBe(0)
    expect(imageData.data[1]).toBe(100)
  })
})

describe('hsl', () => {
  it('returns the input for default bands', () => {
    const imageData = createImageData(1, 1, () => [200, 100, 50])
    const before = Array.from(imageData.data)
    expect(applyHsl(imageData, DEFAULT_HSL)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })

  it('shifts the hue of a matching color', () => {
    const imageData = createImageData(1, 1, () => [255, 0, 0])

    applyHsl(imageData, {
      ...DEFAULT_HSL,
      red: { hue: 100, saturation: 0, luminance: 0 }
    })

    expect(imageData.data[1]).toBeGreaterThan(0)
  })

  it('desaturates a matching color', () => {
    const imageData = createImageData(1, 1, () => [255, 0, 0])

    applyHsl(imageData, {
      ...DEFAULT_HSL,
      red: { hue: 0, saturation: -100, luminance: 0 }
    })

    expect(imageData.data[1]).toBeGreaterThan(0)
  })

  it('leaves gray pixels untouched', () => {
    const imageData = createImageData(1, 1, () => [128, 128, 128])

    applyHsl(imageData, {
      ...DEFAULT_HSL,
      red: { hue: 100, saturation: 100, luminance: 100 }
    })

    expect(Array.from(imageData.data)).toEqual([128, 128, 128, 255])
  })
})

describe('colorGrade', () => {
  it('returns the input when all amounts are 0', () => {
    const imageData = createImageData(1, 1, () => [10, 20, 30])
    const before = Array.from(imageData.data)
    expect(applyColorGrade(imageData, DEFAULT_COLOR_GRADE)).toBe(imageData)
    expect(Array.from(imageData.data)).toEqual(before)
  })

  it('tints shadows blue', () => {
    const imageData = createImageData(1, 1, () => [20, 20, 20])

    applyColorGrade(imageData, {
      ...DEFAULT_COLOR_GRADE,
      shadows: { color: '#0000ff', amount: 100 }
    })

    expect(imageData.data[2]!).toBeGreaterThan(imageData.data[0]!)
  })

  it('affects dark pixels more than bright ones with the shadows channel', () => {
    const state = {
      ...DEFAULT_COLOR_GRADE,
      shadows: { color: '#0000ff', amount: 100 }
    }
    const dark = createImageData(1, 1, () => [20, 20, 20])
    const bright = createImageData(1, 1, () => [230, 230, 230])

    applyColorGrade(dark, state)
    applyColorGrade(bright, state)

    const darkChange = dark.data[2]! - 20
    const brightChange = bright.data[2]! - 230
    expect(darkChange).toBeGreaterThan(brightChange)
  })

  it('ignores invalid colors', () => {
    const imageData = createImageData(1, 1, () => [10, 20, 30])
    const before = Array.from(imageData.data)

    applyColorGrade(imageData, {
      ...DEFAULT_COLOR_GRADE,
      shadows: { color: 'not-a-color', amount: 100 }
    })

    expect(Array.from(imageData.data)).toEqual(before)
  })
})
