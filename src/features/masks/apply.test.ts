import { describe, expect, it } from 'vitest'
import { applyLocalMasks, maskAlphaAt } from './apply'
import {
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
