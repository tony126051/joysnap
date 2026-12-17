import { describe, expect, it } from 'vitest'
import { buildFilterString } from './render'
import { DEFAULT_ADJUSTMENTS } from './types'

describe('buildFilterString', () => {
  it('produces neutral filters for default adjustments', () => {
    expect(buildFilterString(DEFAULT_ADJUSTMENTS)).toBe(
      'brightness(1.000) contrast(1.000) saturate(1.000)'
    )
  })

  it('maps adjustments to filter factors', () => {
    const filter = buildFilterString({
      ...DEFAULT_ADJUSTMENTS,
      brightness: 20,
      contrast: -50,
      saturation: 100
    })
    expect(filter).toContain('brightness(1.200)')
    expect(filter).toContain('contrast(0.500)')
    expect(filter).toContain('saturate(2.000)')
  })

  it('never produces negative factors', () => {
    const filter = buildFilterString({
      ...DEFAULT_ADJUSTMENTS,
      brightness: -200,
      contrast: -200,
      saturation: -200
    })
    expect(filter).toBe('brightness(0.000) contrast(0.000) saturate(0.000)')
  })
})
