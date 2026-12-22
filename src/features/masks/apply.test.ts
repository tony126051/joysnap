import { describe, expect, it } from 'vitest'
import { applyLocalMasks, maskAlphaAt } from './apply'
import {
  createBrushGeometry,
  createMask,
  DEFAULT_LOCAL_ADJUSTMENTS,
  type LinearMaskGeometry,
  type LocalMask,
  type RadialMaskGeometry
} from './types'

function linearMask(geometry: Partial<LinearMaskGeometry> = {}): LocalMask {
  const mask = createMask('linear', 'm1')
  if (mask.type !== 'linear') {
    throw new Error('expected linear mask')
  }
  return { ...mask, geometry: { ...mask.geometry, ...geometry } }
}

function radialMask(geometry: Partial<RadialMaskGeometry> = {}): LocalMask {
  const mask = createMask('radial', 'm1')
  if (mask.type !== 'radial') {
    throw new Error('expected radial mask')
  }
  return { ...mask, geometry: { ...mask.geometry, ...geometry } }
}

function brushMask(data: number[], width = 2, height = 2): LocalMask {
  const mask = createMask('brush', 'b1')
  if (mask.type !== 'brush') {
    throw new Error('expected brush mask')
  }
  return { ...mask, geometry: { width, height, data: Uint8Array.from(data) } }
}

function createImageData(width: number, height: number, fill: [number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < width * height; index += 1) {
    data[index * 4] = fill[0]
    data[index * 4 + 1] = fill[1]
    data[index * 4 + 2] = fill[2]
    data[index * 4 + 3] = 255
  }
  return { data, width, height } as ImageData
}

describe('maskAlphaAt', () => {
  it('ramps along a linear gradient and clamps outside', () => {
    const mask = linearMask({ x1: 0, y1: 0.5, x2: 1, y2: 0.5 })
    expect(maskAlphaAt(mask, 0, 0.5)).toBeCloseTo(0)
    expect(maskAlphaAt(mask, 0.5, 0.5)).toBeCloseTo(0.5)
    expect(maskAlphaAt(mask, 1, 0.5)).toBeCloseTo(1)
    expect(maskAlphaAt(mask, 2, 0.5)).toBe(1)
  })

  it('falls back to full alpha for a zero-length linear mask', () => {
    const mask = linearMask({ x1: 0.5, y1: 0.5, x2: 0.5, y2: 0.5 })
    expect(maskAlphaAt(mask, 0, 0)).toBe(1)
  })

  it('uses the radial distance and feather', () => {
    const mask = radialMask({ cx: 0.5, cy: 0.5, rx: 0.5, ry: 0.5, feather: 0.5 })
    expect(maskAlphaAt(mask, 0.5, 0.5)).toBe(1)
    expect(maskAlphaAt(mask, 0.75, 0.5)).toBe(1)
    expect(maskAlphaAt(mask, 0.875, 0.5)).toBeCloseTo(0.5)
    expect(maskAlphaAt(mask, 1.1, 0.5)).toBe(0)
  })

  it('inverts the alpha', () => {
    const mask = { ...linearMask({ x1: 0, y1: 0.5, x2: 1, y2: 0.5 }), inverted: true }
    expect(maskAlphaAt(mask, 0.25, 0.5)).toBeCloseTo(0.75)
  })

  it('uses the pixel alpha for subject masks', () => {
    const mask = createMask('subject', 's1')
    expect(maskAlphaAt(mask, 0, 0, 0.4)).toBeCloseTo(0.4)
    expect(maskAlphaAt({ ...mask, inverted: true }, 0, 0, 0.4)).toBeCloseTo(0.6)
  })

  it('samples the painted raster for brush masks and clamps edges', () => {
    const mask = brushMask([0, 128, 255, 64])
    expect(maskAlphaAt(mask, 0.25, 0.25)).toBe(0)
    expect(maskAlphaAt(mask, 0.75, 0.25)).toBeCloseTo(128 / 255)
    expect(maskAlphaAt(mask, 0.25, 0.75)).toBe(1)
    expect(maskAlphaAt(mask, 5, 5)).toBeCloseTo(64 / 255)
    expect(maskAlphaAt({ ...mask, inverted: true }, 0.25, 0.25)).toBe(1)
  })

  it('builds brush rasters that match the crop aspect', () => {
    expect(createBrushGeometry('1:1')).toMatchObject({ width: 512, height: 512 })
    expect(createBrushGeometry('16:9')).toMatchObject({ width: 512, height: 288 })
    expect(createBrushGeometry('4:5')).toMatchObject({ width: 410, height: 512 })
    expect(createBrushGeometry('4:5').data).toHaveLength(410 * 512)
  })

  it('treats redeye masks as an un-inverted raster mask', () => {
    const mask = createMask('redeye', 'r1')
    if (mask.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    const painted = {
      ...mask,
      geometry: { width: 2, height: 2, data: Uint8Array.from([0, 128, 255, 64]) }
    }
    expect(maskAlphaAt(painted, 0.25, 0.25)).toBe(0)
    expect(maskAlphaAt(painted, 0.75, 0.25)).toBeCloseTo(128 / 255)
    expect(maskAlphaAt({ ...painted, inverted: true }, 0.25, 0.25)).toBe(0)
    expect(maskAlphaAt({ ...painted, inverted: true }, 0.25, 0.75)).toBe(1)
  })
})

describe('applyLocalMasks', () => {
  it('returns the input with no masks', () => {
    const imageData = createImageData(2, 2, [100, 100, 100])
    expect(applyLocalMasks(imageData, [])).toBe(imageData)
  })

  it('ignores masks without adjustments', () => {
    const imageData = createImageData(2, 2, [100, 100, 100])
    const before = Array.from(imageData.data)
    applyLocalMasks(imageData, [linearMask()])
    expect(Array.from(imageData.data)).toEqual(before)
  })

  it('applies exposure with the mask alpha', () => {
    const imageData = createImageData(2, 2, [100, 100, 100])
    const mask = {
      ...linearMask({ x1: 0, y1: 0, x2: 1, y2: 0 }),
      adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS, exposure: 100 }
    }

    applyLocalMasks(imageData, [mask])

    const left = imageData.data[0] ?? 0
    const right = imageData.data[4] ?? 0
    expect(left).toBeGreaterThan(100)
    expect(right).toBeGreaterThan(left)
  })

  it('desaturates a colored pixel', () => {
    const imageData = createImageData(2, 2, [255, 0, 0])
    const mask = {
      ...radialMask({ cx: 0.5, cy: 0.5, rx: 1, ry: 1, feather: 0 }),
      adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS, saturation: -100 }
    }

    applyLocalMasks(imageData, [mask])

    expect(imageData.data[0]).toBeCloseTo(imageData.data[1]!, -1)
    expect(imageData.data[1]).toBeCloseTo(imageData.data[2]!, -1)
  })

  it('applies adjustments only where the brush mask is painted', () => {
    const imageData = createImageData(2, 2, [100, 100, 100])
    const mask = {
      ...brushMask([255, 0, 0, 0]),
      adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS, exposure: 100 }
    }

    applyLocalMasks(imageData, [mask])

    expect(imageData.data[0] ?? 0).toBeGreaterThan(100)
    expect(imageData.data[4]).toBe(100)
    expect(imageData.data[8]).toBe(100)
  })

  it('warms with a positive temperature', () => {
    const imageData = createImageData(2, 2, [120, 120, 120])
    const mask = {
      ...radialMask({ cx: 0.5, cy: 0.5, rx: 1, ry: 1, feather: 0 }),
      adjustments: { ...DEFAULT_LOCAL_ADJUSTMENTS, temperature: 100 }
    }

    applyLocalMasks(imageData, [mask])

    expect(imageData.data[0]!).toBeGreaterThan(120)
    expect(imageData.data[2]!).toBeLessThan(120)
  })
})
