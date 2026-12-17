import { describe, expect, it } from 'vitest'
import {
  adjustmentsForFilter,
  DEFAULT_ADJUSTMENTS,
  isDefaultAdjustments,
  resolveAdjustments
} from './types'

describe('adjustmentsForFilter', () => {
  it('returns defaults for no filter', () => {
    expect(adjustmentsForFilter(null)).toEqual(DEFAULT_ADJUSTMENTS)
  })

  it('returns the preset values', () => {
    expect(adjustmentsForFilter('mono')).toMatchObject({ saturation: -100, contrast: 12 })
    expect(adjustmentsForFilter('warm')).toMatchObject({ temperature: 25, saturation: 8 })
  })
})

describe('resolveAdjustments', () => {
  it('adds manual values on top of the filter base', () => {
    const resolved = resolveAdjustments('warm', {
      ...DEFAULT_ADJUSTMENTS,
      brightness: 10,
      temperature: -5
    })

    expect(resolved.brightness).toBe(10)
    expect(resolved.temperature).toBe(20)
    expect(resolved.saturation).toBe(8)
  })

  it('clamps to the allowed range', () => {
    const resolved = resolveAdjustments('mono', {
      ...DEFAULT_ADJUSTMENTS,
      saturation: -50
    })
    expect(resolved.saturation).toBe(-100)
  })
})

describe('isDefaultAdjustments', () => {
  it('detects default and modified values', () => {
    expect(isDefaultAdjustments(DEFAULT_ADJUSTMENTS)).toBe(true)
    expect(isDefaultAdjustments({ ...DEFAULT_ADJUSTMENTS, brightness: 1 })).toBe(false)
  })
})
