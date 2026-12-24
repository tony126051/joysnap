import { describe, expect, it } from 'vitest'
import { analyzeFaceComposition, createCompositionTestImage } from './faceComposition'

describe('face composition analysis', () => {
  it('detects a centered skin region and reports well-centered hints', () => {
    const image = createCompositionTestImage(128, 128, { x: 44, y: 44, w: 40, h: 40 })
    const result = analyzeFaceComposition(image)
    expect(result.found).toBe(true)
    expect(result.box!.x).toBeGreaterThanOrEqual(0.31)
    expect(result.box!.x).toBeLessThanOrEqual(0.38)
    expect(Math.abs(result.centerOffsetX)).toBeLessThan(0.08)
    expect(Math.abs(result.centerOffsetY)).toBeLessThan(0.08)
    expect(result.hints).toContain('wellCentered')
  })

  it('detects an off-center face', () => {
    const image = createCompositionTestImage(128, 128, { x: 84, y: 18, w: 34, h: 34 })
    const result = analyzeFaceComposition(image)
    expect(result.found).toBe(true)
    expect(result.centerOffsetX).toBeGreaterThan(0.1)
    expect(result.centerOffsetY).toBeLessThan(-0.1)
    expect(result.hints).toContain('offCenterRight')
    expect(result.hints).toContain('offCenterUp')
  })

  it('warns when the face is too small', () => {
    const image = createCompositionTestImage(128, 128, { x: 58, y: 58, w: 12, h: 12 })
    const result = analyzeFaceComposition(image)
    expect(result.found).toBe(true)
    expect(result.hints).toContain('tooSmall')
  })

  it('returns found=false when there is no skin region', () => {
    const image = createCompositionTestImage(128, 128, null)
    const result = analyzeFaceComposition(image)
    expect(result.found).toBe(false)
    expect(result.box).toBeNull()
    expect(result.hints).toEqual([])
  })
})
