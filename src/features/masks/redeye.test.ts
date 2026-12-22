import { describe, expect, it } from 'vitest'
import { applyLocalMasks, applyRedeye, isRedDominant, maskAlphaAt } from './apply'
import {
  createMask,
  DEFAULT_REDEYE_INTENSITY,
  type BrushMaskGeometry,
  type LocalMask
} from './types'

type RedeyeMask = Extract<LocalMask, { type: 'redeye' }>

function createImageData(rgb: [number, number, number], alpha = 255): ImageData {
  const data = new Uint8ClampedArray([rgb[0], rgb[1], rgb[2], alpha])
  return { data, width: 1, height: 1 } as ImageData
}

function redeyeMask(
  coverage: number,
  options: { intensity?: number; inverted?: boolean } = {}
): RedeyeMask {
  const mask = createMask('redeye', 'redeye-1')
  if (mask.type !== 'redeye') {
    throw new Error('expected a redeye mask')
  }
  const geometry: BrushMaskGeometry = {
    width: 1,
    height: 1,
    data: Uint8Array.from([coverage])
  }
  return {
    ...mask,
    geometry,
    inverted: options.inverted ?? mask.inverted,
    redeyeIntensity: options.intensity ?? mask.redeyeIntensity
  }
}

describe('createMask redeye', () => {
  it('creates a non-inverted redeye mask with brush geometry and full intensity', () => {
    const mask = createMask('redeye', 'r1', '16:9')
    expect(mask.type).toBe('redeye')
    expect(mask.inverted).toBe(false)
    expect(DEFAULT_REDEYE_INTENSITY).toBe(100)
    if (mask.type !== 'redeye') {
      throw new Error('expected a redeye mask')
    }
    expect(mask.redeyeIntensity).toBe(DEFAULT_REDEYE_INTENSITY)
    expect(mask.geometry).toMatchObject({ width: 512, height: 288 })
    expect(mask.geometry.data).toHaveLength(512 * 288)
    expect(mask.adjustments).toEqual({
      exposure: 0,
      contrast: 0,
      saturation: 0,
      temperature: 0
    })
  })
})

describe('isRedDominant', () => {
  it('flags saturated red pixels', () => {
    expect(isRedDominant(180, 50, 50)).toBe(true)
    expect(isRedDominant(200, 30, 30)).toBe(true)
    expect(isRedDominant(120, 50, 50)).toBe(true)
  })

  it('rejects skin, grey, blue and dim pixels', () => {
    expect(isRedDominant(210, 160, 130)).toBe(false)
    expect(isRedDominant(220, 170, 140)).toBe(false)
    expect(isRedDominant(128, 128, 128)).toBe(false)
    expect(isRedDominant(40, 60, 140)).toBe(false)
    // r 未超過 90
    expect(isRedDominant(90, 10, 10)).toBe(false)
  })
})

describe('maskAlphaAt for redeye', () => {
  it('samples the painted raster and ignores inverted', () => {
    const mask = redeyeMask(128)
    expect(maskAlphaAt(mask, 0.5, 0.5)).toBeCloseTo(128 / 255)
    expect(maskAlphaAt({ ...mask, inverted: true }, 0.5, 0.5)).toBeCloseTo(128 / 255)
  })
})

describe('applyRedeye', () => {
  it('removes red at alpha 1 and strength 100', () => {
    const imageData = createImageData([180, 50, 50])
    applyRedeye(imageData, redeyeMask(255, { intensity: 100 }))

    expect(imageData.data[0]).toBe(50)
    expect(imageData.data[1]).toBe(50)
    expect(imageData.data[2]).toBe(50)
  })

  it('scales the correction with intensity', () => {
    const imageData = createImageData([180, 50, 50])
    applyRedeye(imageData, redeyeMask(255, { intensity: 50 }))

    expect(imageData.data[0]).toBe(115)
    expect(imageData.data[1]).toBe(50)
    expect(imageData.data[2]).toBe(50)
  })

  it('scales the correction with mask alpha', () => {
    const imageData = createImageData([180, 50, 50])
    applyRedeye(imageData, redeyeMask(128, { intensity: 100 }))

    expect(imageData.data[0]).toBe(115)
    expect(imageData.data[1]).toBe(50)
    expect(imageData.data[2]).toBe(50)
  })

  it('leaves skin tones, grey and blue pixels unchanged', () => {
    const samples: Array<[number, number, number]> = [
      [210, 160, 130],
      [220, 170, 140],
      [128, 128, 128],
      [40, 60, 140]
    ]
    for (const rgb of samples) {
      const imageData = createImageData(rgb)
      applyRedeye(imageData, redeyeMask(255, { intensity: 100 }))
      expect([imageData.data[0], imageData.data[1], imageData.data[2]]).toEqual(rgb)
    }
  })

  it('is a no-op when the mask alpha is zero', () => {
    const imageData = createImageData([200, 30, 30])
    applyRedeye(imageData, redeyeMask(0, { intensity: 100 }))
    expect([imageData.data[0], imageData.data[1], imageData.data[2]]).toEqual([200, 30, 30])
  })

  it('is a no-op when the intensity is zero', () => {
    const imageData = createImageData([200, 30, 30])
    applyRedeye(imageData, redeyeMask(255, { intensity: 0 }))
    expect([imageData.data[0], imageData.data[1], imageData.data[2]]).toEqual([200, 30, 30])
  })

  it('ignores inverted and still skips erased regions', () => {
    const imageData = createImageData([200, 30, 30])
    applyRedeye(imageData, redeyeMask(0, { inverted: true }))
    expect([imageData.data[0], imageData.data[1], imageData.data[2]]).toEqual([200, 30, 30])
  })

  it('does not mutate the mask raster', () => {
    const mask = redeyeMask(255, { intensity: 100 })
    const snapshot = Uint8Array.from(mask.geometry.data)
    const imageData = createImageData([200, 30, 30])
    applyRedeye(imageData, mask)
    expect(mask.geometry.data).toEqual(snapshot)
  })
})

describe('applyLocalMasks with redeye', () => {
  it('applies redeye masks even without adjustments', () => {
    const imageData = createImageData([200, 30, 30])
    applyLocalMasks(imageData, [redeyeMask(255, { intensity: 100 })])

    expect([imageData.data[0], imageData.data[1], imageData.data[2]]).toEqual([30, 30, 30])
  })

  it('applies redeye before other adjustment masks', () => {
    const imageData = createImageData([200, 30, 30])
    const redeye = redeyeMask(255, { intensity: 100 })
    const exposureMask = createMask('linear', 'linear-1')
    const adjusted: LocalMask = {
      ...exposureMask,
      adjustments: { ...exposureMask.adjustments, exposure: 100 }
    }

    applyLocalMasks(imageData, [adjusted, redeye])

    // redeye 先把 R 從 200 降到 30，後續曝光只放大已修正的像素
    expect(imageData.data[0] ?? 0).toBeGreaterThan(30)
    expect(imageData.data[0] ?? 0).toBeLessThan(150)
  })
})
